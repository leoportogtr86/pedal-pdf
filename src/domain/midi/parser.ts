import type { MidiEvent } from "./types";
export function parseMidi(
  raw: readonly number[],
  portId: string,
  timestamp: number,
): MidiEvent | null {
  if (
    !portId ||
    !Number.isFinite(timestamp) ||
    timestamp < 0 ||
    raw.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
  )
    return null;
  const status = raw[0];
  if (status === undefined || status < 0x80 || status >= 0xf0) return null;
  const command = status >> 4;
  const length = command === 0xc ? 2 : 3;
  if (
    ![0x8, 0x9, 0xb, 0xc].includes(command) ||
    raw.length !== length ||
    raw.slice(1).some((n) => n > 127)
  )
    return null;
  const kind =
    command === 0xc
      ? "pc"
      : command === 0xb
        ? "cc"
        : command === 0x8 || raw[2] === 0
          ? "noteOff"
          : "noteOn";
  return {
    portId,
    timestamp,
    kind,
    channel: status & 15,
    number: raw[1],
    ...(command === 0xc ? {} : { value: raw[2] }),
    raw: [...raw],
  };
}
