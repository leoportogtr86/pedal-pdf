import type { Mapping, MidiEvent } from "./types";
export function matchesAddress(m: Mapping, e: MidiEvent) {
  return (
    m.portId === e.portId &&
    (m.channel === "any" || m.channel === e.channel) &&
    m.kind === e.kind &&
    m.number === e.number
  );
}
// Sobreposições são bloqueadas mesmo com triggers diferentes: nenhuma ordem implícita.
export function conflicts(a: Mapping, b: Mapping) {
  return (
    a.id !== b.id &&
    a.portId === b.portId &&
    (a.channel === "any" || b.channel === "any" || a.channel === b.channel) &&
    a.kind === b.kind &&
    a.number === b.number
  );
}
export class MidiMatcher {
  private state = new Map<string, { high: boolean; last: number }>();
  reset() {
    this.state.clear();
  }
  match(mappings: readonly Mapping[], event: MidiEvent): Mapping[] {
    return mappings.filter((m) => {
      if (!matchesAddress(m, event)) return false;
      const previous = this.state.get(m.id) ?? { high: false, last: -Infinity };
      const value = event.value ?? event.number;
      const high = value >= (m.threshold ?? 64);
      const eligible =
        m.trigger === "any" ||
        (m.trigger === "exact" && value === m.value) ||
        (m.trigger === "rising" && high && !previous.high) ||
        (m.trigger === "falling" && !high && previous.high) ||
        (m.trigger === "toggle" && high !== previous.high);
      const fire = eligible && event.timestamp - previous.last >= m.debounceMs;
      this.state.set(m.id, {
        high,
        last: fire ? event.timestamp : previous.last,
      });
      return fire;
    });
  }
}
