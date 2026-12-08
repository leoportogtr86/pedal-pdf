import { parseMidi } from "../../domain/midi/parser";
import type { InputAdapter, MidiEvent } from "../../domain/midi/types";
export class SimulatorAdapter implements InputAdapter {
  private listeners = new Set<(event: MidiEvent) => void>();
  private running = false;
  async start() {
    this.running = true;
  }
  subscribe(fn: (event: MidiEvent) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  stop() {
    this.running = false;
  }
  emit(raw: readonly number[]) {
    if (!this.running) return;
    const event = parseMidi(raw, "simulator", performance.now());
    if (event) this.listeners.forEach((fn) => fn(event));
  }
}
