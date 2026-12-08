import type { InputAdapter, MidiEvent } from "../../domain/midi/types";
import { parseMidi } from "../../domain/midi/parser";
export interface InputPort {
  id: string;
  name: string;
  manufacturer: string;
  state: string;
  selected: boolean;
}
export class WebMidiAdapter implements InputAdapter {
  private access?: MIDIAccess;
  private listeners = new Set<(event: MidiEvent) => void>();
  private stateListeners = new Set<() => void>();
  private selected = new Set<string>();
  private attached = new Map<
    string,
    { input: MIDIInput; handler: (event: MIDIMessageEvent) => void }
  >();
  private generation = 0;
  private pending?: Promise<void>;
  private active = false;
  private changed = () => {
    this.reconcile();
    this.stateListeners.forEach((fn) => fn());
  };
  constructor(
    private request = () => navigator.requestMIDIAccess({ sysex: false }),
  ) {}
  async start(): Promise<void> {
    if (this.active) return;
    if (this.pending) return this.pending;
    const generation = this.generation;
    const pending = (async () => {
      const access = await this.request();
      if (generation !== this.generation) return;
      this.access = access;
      this.active = true;
      access.addEventListener("statechange", this.changed);
      this.changed();
    })();
    this.pending = pending;
    try {
      await pending;
    } finally {
      if (this.pending === pending) this.pending = undefined;
    }
  }
  subscribe(fn: (event: MidiEvent) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  subscribeState(fn: () => void) {
    this.stateListeners.add(fn);
    return () => {
      this.stateListeners.delete(fn);
    };
  }
  ports(): InputPort[] {
    return Array.from(this.access?.inputs.values() ?? []).map((p) => ({
      id: p.id,
      name: p.name ?? "Entrada sem nome",
      manufacturer: p.manufacturer ?? "",
      state: p.state,
      selected: this.selected.has(p.id),
    }));
  }
  select(id: string, enabled: boolean) {
    if (enabled) this.selected.add(id);
    else this.selected.delete(id);
    this.changed();
  }
  private reconcile() {
    for (const [id, { input, handler }] of this.attached) {
      if (
        !this.active ||
        !this.selected.has(id) ||
        this.access?.inputs.get(id) !== input ||
        input.state !== "connected"
      ) {
        input.removeEventListener("midimessage", handler);
        void input.close().catch(() => undefined);
        this.attached.delete(id);
      }
    }
    if (!this.active) return;
    for (const input of this.access?.inputs.values() ?? []) {
      if (
        input.state !== "connected" ||
        !this.selected.has(input.id) ||
        this.attached.has(input.id)
      )
        continue;
      const generation = this.generation;
      const handler = (message: MIDIMessageEvent) => {
        if (!message.data) return;
        const event = parseMidi(
          Array.from(message.data),
          input.id,
          performance.now(),
        );
        if (event) this.listeners.forEach((fn) => fn(event));
      };
      // Reserva antes do open assíncrono: statechange nunca adiciona um segundo handler.
      this.attached.set(input.id, { input, handler });
      void input
        .open()
        .then(() => {
          if (
            generation !== this.generation ||
            this.attached.get(input.id)?.handler !== handler
          ) {
            if (!this.attached.has(input.id))
              void input.close().catch(() => undefined);
            return;
          }
          input.addEventListener("midimessage", handler);
        })
        .catch(() => {
          if (this.attached.get(input.id)?.handler === handler)
            this.attached.delete(input.id);
          this.onError?.(
            "Não foi possível abrir a entrada MIDI. Feche outros editores e reconecte.",
          );
        });
    }
  }
  onError?: (message: string) => void;
  stop() {
    this.generation++;
    this.pending = undefined;
    this.active = false;
    this.access?.removeEventListener("statechange", this.changed);
    this.reconcile();
    this.access = undefined;
    this.stateListeners.forEach((fn) => fn());
  }
}
