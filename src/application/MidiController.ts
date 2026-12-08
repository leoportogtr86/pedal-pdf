import { RingBuffer } from "../domain/midi/RingBuffer";
import { MidiMatcher, conflicts } from "../domain/midi/matcher";
import type { Action, Mapping, MidiEvent } from "../domain/midi/types";
import { SimulatorAdapter } from "../infrastructure/midi/SimulatorAdapter";
import {
  WebMidiAdapter,
  type InputPort,
} from "../infrastructure/midi/WebMidiAdapter";
import {
  defaultProfile,
  loadProfiles,
  saveProfiles,
  validateProfile,
  type Profile,
} from "../infrastructure/storage/profiles";
export interface LearnState {
  action: Action;
  event?: MidiEvent;
  editingId?: string;
}
interface Snapshot {
  profiles: Profile[];
  events: MidiEvent[];
  learn: LearnState | null;
  message: string;
  ports: InputPort[];
  connected: boolean;
  paused: boolean;
  received: number;
}
export class MidiController {
  readonly simulator = new SimulatorAdapter();
  readonly web: WebMidiAdapter;
  private matcher = new MidiMatcher();
  private monitor = new RingBuffer<MidiEvent>(500);
  private listeners = new Set<() => void>();
  private cleanups: (() => void)[] = [];
  private timer?: ReturnType<typeof setTimeout>;
  private snapshot: Snapshot;
  constructor(
    private dispatch: (action: Action) => void,
    web = new WebMidiAdapter(),
  ) {
    this.web = web;
    const loaded = loadProfiles();
    this.snapshot = {
      profiles: loaded.profiles,
      events: [],
      learn: null,
      message: loaded.error,
      ports: [],
      connected: false,
      paused: false,
      received: 0,
    };
  }
  getSnapshot = () => this.snapshot;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  private update(patch: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((fn) => fn());
  }
  get profile() {
    return this.snapshot.profiles[0];
  }
  start() {
    if (this.cleanups.length) return;
    this.cleanups = [
      this.simulator.subscribe(this.receive),
      this.web.subscribe(this.receive),
      this.web.subscribeState(() => {
        this.matcher.reset();
        this.update({ ports: this.web.ports() });
      }),
    ];
    this.web.onError = (message) => this.update({ message });
    void this.simulator.start();
  }
  stop() {
    this.cleanups.forEach((fn) => fn());
    this.cleanups = [];
    this.simulator.stop();
    this.web.stop();
    clearTimeout(this.timer);
    this.matcher.reset();
    this.update({ learn: null, connected: false, ports: [] });
  }
  receive = (event: MidiEvent) => {
    if (!this.snapshot.paused) this.monitor.push(event);
    const events = this.snapshot.paused
      ? this.snapshot.events
      : this.monitor.values();
    const learning = this.snapshot.learn;
    if (learning) {
      if (!learning.event) {
        clearTimeout(this.timer);
        this.update({
          events,
          received: this.snapshot.received + 1,
          learn: { ...learning, event },
          message: "Evento capturado. Revise e confirme o mapeamento.",
        });
      } else this.update({ events, received: this.snapshot.received + 1 });
      return;
    }
    this.update({ events, received: this.snapshot.received + 1 });
    for (const mapping of this.matcher.match(this.profile.mappings, event))
      this.dispatch(mapping.action);
  };
  async connect() {
    try {
      if (!window.isSecureContext)
        throw new Error("MIDI exige localhost ou HTTPS.");
      if (!navigator.requestMIDIAccess)
        throw new Error(
          "Web MIDI indisponível. Use Chrome/Edge ou continue com teclado e simulador.",
        );
      await this.web.start();
      this.update({
        connected: true,
        message: "MIDI autorizado. Selecione as entradas que deseja ouvir.",
      });
    } catch (error) {
      this.update({
        message:
          error instanceof DOMException && error.name === "NotAllowedError"
            ? "Permissão MIDI negada. Autorize o acesso nas configurações do navegador; o leitor continua disponível."
            : error instanceof Error
              ? error.message
              : "Falha ao conectar MIDI.",
      });
    }
  }
  disconnect() {
    this.web.stop();
    this.matcher.reset();
    this.update({
      connected: false,
      ports: [],
      message: "MIDI desconectado. O simulador continua disponível.",
    });
  }
  notify(message: string) {
    this.update({ message });
  }
  pause() {
    this.update({ paused: !this.snapshot.paused });
  }
  clear() {
    this.monitor.clear();
    this.update({ events: [] });
  }
  learn(action: Action, editingId?: string) {
    clearTimeout(this.timer);
    this.matcher.reset();
    this.update({
      learn: { action, editingId },
      message:
        "Aguardando evento por até 15 segundos. A navegação MIDI está suspensa.",
    });
    this.timer = setTimeout(() => {
      this.update({
        learn: null,
        message: "Tempo de aprendizado esgotado. Tente novamente.",
      });
    }, 15000);
  }
  cancelLearn() {
    clearTimeout(this.timer);
    this.matcher.reset();
    this.update({ learn: null, message: "Aprendizado cancelado." });
  }
  candidate(
    trigger: Mapping["trigger"],
    debounceMs: number,
    value: number,
    threshold: number,
  ): Mapping | null {
    const l = this.snapshot.learn;
    if (!l?.event) return null;
    const e = l.event;
    return {
      id: l.editingId ?? crypto.randomUUID(),
      portId: e.portId,
      channel: e.channel,
      kind: e.kind,
      number: e.number,
      action: l.action,
      trigger,
      debounceMs,
      value,
      threshold,
    };
  }
  saveMapping(mapping: Mapping, replace = false) {
    const others = this.profile.mappings.filter((m) => m.id !== mapping.id);
    if (!replace && others.some((m) => conflicts(mapping, m))) {
      this.update({
        message:
          "Conflito: esse controle já está associado. Escolha substituir ou cancelar.",
      });
      return false;
    }
    try {
      const error = this.commitProfile(
        validateProfile({
          ...this.profile,
          mappings: [...others.filter((m) => !conflicts(mapping, m)), mapping],
        }),
      );
      this.cancelLearn();
      this.notify(error || "Mapeamento salvo neste navegador.");
      return true;
    } catch (error) {
      this.notify(String(error));
      return false;
    }
  }
  private persist(profiles: Profile[]) {
    this.matcher.reset();
    const error = saveProfiles(profiles);
    this.update({ profiles, ...(error ? { message: error } : {}) });
    return error;
  }
  commitProfile(profile: Profile) {
    return this.persist([profile, ...this.snapshot.profiles.slice(1)]);
  }
  selectProfile(id: string) {
    this.cancelLearn();
    const selected = this.snapshot.profiles.find((p) => p.id === id);
    if (selected)
      this.persist([
        selected,
        ...this.snapshot.profiles.filter((p) => p.id !== id),
      ]);
  }
  createProfile() {
    if (this.snapshot.profiles.length >= 50) {
      this.notify("Limite de 50 perfis atingido.");
      return;
    }
    const p = defaultProfile();
    p.name = "Novo perfil";
    p.mappings = [];
    this.cancelLearn();
    this.persist([p, ...this.snapshot.profiles]);
  }
  deleteProfile() {
    this.cancelLearn();
    this.persist(
      this.snapshot.profiles.length > 1
        ? this.snapshot.profiles.slice(1)
        : [defaultProfile()],
    );
  }
  removeMapping(id: string) {
    this.commitProfile({
      ...this.profile,
      mappings: this.profile.mappings.filter((m) => m.id !== id),
    });
  }
  importProfile(value: unknown) {
    const p = validateProfile(value);
    if (this.snapshot.profiles.length >= 50)
      throw new Error("Limite de 50 perfis atingido.");
    this.cancelLearn();
    const error = this.persist([
      { ...p, id: crypto.randomUUID() },
      ...this.snapshot.profiles,
    ]);
    this.notify(
      error || "Perfil importado. Selecione e confira as portas MIDI.",
    );
  }
  rememberPorts() {
    const hints = { ...this.profile.deviceHints };
    for (const p of this.snapshot.ports)
      if (p.selected)
        hints[p.id] = { name: p.name, manufacturer: p.manufacturer };
    this.commitProfile({ ...this.profile, deviceHints: hints });
  }
  rebindPort(oldId: string, newId: string) {
    try {
      this.commitProfile(
        validateProfile({
          ...this.profile,
          mappings: this.profile.mappings.map((m) =>
            m.portId === oldId ? { ...m, portId: newId } : m,
          ),
        }),
      );
      this.notify("Porta reassociada por confirmação explícita.");
    } catch (error) {
      this.notify(String(error));
    }
  }
}
