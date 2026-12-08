import { RingBuffer } from "../domain/midi/RingBuffer";
import { describe, expect, it } from "vitest";
import { parseMidi } from "../domain/midi/parser";
import { conflicts, MidiMatcher } from "../domain/midi/matcher";
import type { Mapping } from "../domain/midi/types";
import { applyAction } from "../domain/viewer/actions";
const mapping: Mapping = {
  id: "1",
  portId: "simulator",
  channel: 0,
  kind: "cc",
  number: 20,
  action: "NEXT_PAGE",
  trigger: "rising",
  debounceMs: 100,
};
const event = (value: number, time: number) =>
  parseMidi([0xb0, 20, value], "simulator", time)!;
describe("parser MIDI", () => {
  it.each([
    [0xc0, 5],
    [0xb0, 20, 127],
    [0x90, 60, 100],
    [0x80, 60, 64],
  ])("aceita mensagem %j", (...raw) =>
    expect(parseMidi(raw, "p", 0)).not.toBeNull(),
  );
  it("normaliza Note On zero em Off e canal 16", () =>
    expect(parseMidi([0x9f, 60, 0], "p", 0)).toMatchObject({
      kind: "noteOff",
      channel: 15,
      number: 60,
    }));
  it.each([
    [],
    [0xc0],
    [0xc0, 1, 2],
    [0xb0, 1, 128],
    [0x90, 1],
    [0xf8],
    [0xfe],
    [0xf0, 1, 0xf7],
    [0xe0, 1, 2],
    [0x70, 1, 2],
    [0xb0, 1, -1],
    [0xb0, 1, 1.5],
  ])("rejeita %j", (...raw) => expect(parseMidi(raw, "p", 0)).toBeNull());
});
describe("matching e triggers", () => {
  it("rising rearma e mantém debounce por binding", () => {
    const m = new MidiMatcher();
    expect(m.match([mapping], event(127, 0))).toHaveLength(1);
    expect(m.match([mapping], event(127, 150))).toHaveLength(0);
    m.match([mapping], event(0, 160));
    expect(m.match([mapping], event(127, 170))).toHaveLength(1);
  });
  it("PC repetido não é deduplicado permanentemente", () => {
    const m = new MidiMatcher();
    const p = {
      ...mapping,
      kind: "pc" as const,
      number: 5,
      trigger: "any" as const,
    };
    expect(
      [0, 50, 101, 202].map(
        (t) => m.match([p], parseMidi([0xc0, 5], "simulator", t)!).length,
      ),
    ).toEqual([1, 0, 1, 1]);
  });
  it("falling exige alto anterior; toggle alterna em cada lado", () => {
    const m = new MidiMatcher();
    const f = { ...mapping, trigger: "falling" as const, debounceMs: 0 };
    expect(
      [0, 127, 0, 0].map((v, i) => m.match([f], event(v, i)).length),
    ).toEqual([0, 0, 1, 0]);
    m.reset();
    const t = { ...f, trigger: "toggle" as const };
    expect(
      [0, 127, 100, 0, 127].map((v, i) => m.match([t], event(v, i)).length),
    ).toEqual([0, 1, 0, 1, 1]);
  });
  it("exact, any e debounce independente", () => {
    const m = new MidiMatcher();
    const a = { ...mapping, trigger: "exact" as const, value: 127 };
    const b = { ...a, id: "2" };
    expect(m.match([a, b], event(127, 0))).toHaveLength(2);
    expect(m.match([a], event(0, 200))).toHaveLength(0);
  });
  it("isola portas/canais/tipos/números e reset", () => {
    const m = new MidiMatcher();
    for (const patch of [
      { portId: "other" },
      { channel: 1 },
      { kind: "noteOn" as const },
      { number: 21 },
    ])
      expect(m.match([mapping], { ...event(127, 0), ...patch })).toHaveLength(
        0,
      );
    expect(
      m.match([{ ...mapping, channel: "any" }], {
        ...event(127, 0),
        channel: 15,
      }),
    ).toHaveLength(1);
    m.reset();
    expect(m.match([mapping], event(127, 0))).toHaveLength(1);
  });
  it("detecta canais sobrepostos", () => {
    expect(conflicts(mapping, { ...mapping, id: "2", channel: "any" })).toBe(
      true,
    );
    expect(conflicts(mapping, { ...mapping, id: "2", channel: 2 })).toBe(false);
  });
  it("Note On/Off dispara apenas uma vez", () => {
    const m = new MidiMatcher();
    const n = {
      ...mapping,
      kind: "noteOn" as const,
      number: 60,
      trigger: "any" as const,
    };
    expect(
      m.match([n], parseMidi([0x90, 60, 100], "simulator", 0)!),
    ).toHaveLength(1);
    expect(
      m.match([n], parseMidi([0x90, 60, 0], "simulator", 200)!),
    ).toHaveLength(0);
  });
});
it("limita páginas e zoom, alterna palco", () => {
  const s = { page: 1, pages: 3, zoom: 1, stage: false };
  expect(applyAction(s, "PREVIOUS_PAGE").page).toBe(1);
  expect(applyAction({ ...s, page: 3 }, "NEXT_PAGE").page).toBe(3);
  expect(applyAction(s, "LAST_PAGE").page).toBe(3);
  expect(applyAction({ ...s, zoom: 4 }, "ZOOM_IN").zoom).toBe(4);
  expect(applyAction({ ...s, pages: 0 }, "LAST_PAGE").page).toBe(1);
  expect(applyAction(s, "TOGGLE_STAGE_MODE").stage).toBe(true);
});

it("buffer circular preserva ordem, sobrescreve o mais antigo e libera referências", () => {
  const buffer = new RingBuffer<number>(3);
  for (const n of [1, 2, 3, 4, 5]) buffer.push(n);
  expect(buffer.values()).toEqual([3, 4, 5]);
  buffer.clear();
  expect(buffer.values()).toEqual([]);
  buffer.push(6);
  expect(buffer.values()).toEqual([6]);
});
