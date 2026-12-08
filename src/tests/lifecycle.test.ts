import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WebMidiAdapter } from "../infrastructure/midi/WebMidiAdapter";
import { SimulatorAdapter } from "../infrastructure/midi/SimulatorAdapter";
import { MidiController } from "../application/MidiController";
import {
  defaultProfile,
  validateProfile,
  PROFILE_KEY,
} from "../infrastructure/storage/profiles";
import { parseMidi } from "../domain/midi/parser";
class FakeInput extends EventTarget {
  id = "test";
  name = "Entrada de teste";
  manufacturer = "Sintético";
  state = "connected";
  open = vi.fn(async () => this);
  close = vi.fn(async () => this);
  emit() {
    const event = new Event("midimessage");
    Object.defineProperty(event, "data", { value: Uint8Array.from([0xc0, 5]) });
    this.dispatchEvent(event);
  }
}
function fakeAccess(input: FakeInput) {
  const access = new EventTarget() as EventTarget & {
    inputs: Map<string, FakeInput>;
  };
  access.inputs = new Map([[input.id, input]]);
  return access;
}
beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
describe("lifecycle MIDI", () => {
  it("porta explícita, hotplug e StrictMode sem eventos duplicados", async () => {
    const input = new FakeInput();
    const access = fakeAccess(input);
    const request = vi.fn(async () => access as unknown as MIDIAccess);
    const adapter = new WebMidiAdapter(request);
    const receive = vi.fn();
    let off = adapter.subscribe(receive);
    await adapter.start();
    input.emit();
    expect(receive).toHaveBeenCalledTimes(0);
    adapter.select("test", true);
    await Promise.resolve();
    input.emit();
    expect(receive).toHaveBeenCalledTimes(1);
    access.dispatchEvent(new Event("statechange"));
    access.dispatchEvent(new Event("statechange"));
    input.emit();
    expect(receive).toHaveBeenCalledTimes(2);
    input.state = "disconnected";
    access.dispatchEvent(new Event("statechange"));
    input.emit();
    expect(receive).toHaveBeenCalledTimes(2);
    input.state = "connected";
    access.dispatchEvent(new Event("statechange"));
    await Promise.resolve();
    input.emit();
    expect(receive).toHaveBeenCalledTimes(3);
    off();
    adapter.stop();
    off = adapter.subscribe(receive);
    await adapter.start();
    await Promise.resolve();
    input.emit();
    expect(receive).toHaveBeenCalledTimes(4);
    off();
    adapter.stop();
    input.emit();
    expect(receive).toHaveBeenCalledTimes(4);
  });
  it("ignora autorização resolvida depois de stop e propaga recusa", async () => {
    let resolve!: (a: MIDIAccess) => void;
    const request = () =>
      new Promise<MIDIAccess>((r) => {
        resolve = r;
      });
    const adapter = new WebMidiAdapter(request);
    const pending = adapter.start();
    adapter.stop();
    resolve(fakeAccess(new FakeInput()) as unknown as MIDIAccess);
    await pending;
    expect(adapter.ports()).toEqual([]);
    await expect(
      new WebMidiAdapter(async () => {
        throw new Error("negada");
      }).start(),
    ).rejects.toThrow("negada");
  });
  it("simulador compartilha normalização e respeita cleanup", async () => {
    const sim = new SimulatorAdapter();
    const receive = vi.fn();
    const off = sim.subscribe(receive);
    await sim.start();
    sim.emit([0x90, 60, 0]);
    expect(receive.mock.calls[0][0].kind).toBe("noteOff");
    off();
    sim.emit([0xc0, 5]);
    expect(receive).toHaveBeenCalledTimes(1);
    sim.stop();
  });
});
describe("learn e armazenamento", () => {
  it("não despacha durante captura/confirmação, cancela e expira em 15s", () => {
    vi.useFakeTimers();
    const dispatch = vi.fn();
    const c = new MidiController(dispatch);
    c.start();
    c.learn("NEXT_PAGE");
    c.receive(parseMidi([0xc0, 5], "simulator", 100)!);
    c.receive(parseMidi([0xc0, 5], "simulator", 300)!);
    expect(dispatch).not.toHaveBeenCalled();
    expect(c.getSnapshot().learn?.event?.number).toBe(5);
    c.cancelLearn();
    c.receive(parseMidi([0xc0, 5], "simulator", 500)!);
    expect(dispatch).toHaveBeenCalledTimes(1);
    c.learn("NEXT_PAGE");
    vi.advanceTimersByTime(15000);
    expect(c.getSnapshot().learn).toBeNull();
    expect(c.getSnapshot().message).toContain("esgotado");
    c.stop();
  });
  it("exige resolução de conflito, persiste e mantém buffer de 500", () => {
    const c = new MidiController(vi.fn());
    c.learn("LAST_PAGE");
    c.receive(parseMidi([0xc0, 5], "simulator", 100)!);
    const candidate = c.candidate("any", 100, 127, 64)!;
    expect(c.saveMapping(candidate)).toBe(false);
    expect(c.saveMapping(candidate, true)).toBe(true);
    expect(c.profile.mappings.find((m) => m.number === 5)?.action).toBe(
      "LAST_PAGE",
    );
    expect(JSON.parse(localStorage.getItem(PROFILE_KEY)!)[0].mappings).toEqual(
      c.profile.mappings,
    );
    const restored = new MidiController(vi.fn());
    expect(restored.profile).toEqual(c.profile);
    for (let i = 0; i < 600; i++)
      c.receive(parseMidi([0xc0, 5], "simulator", i * 101)!);
    expect(c.getSnapshot().events).toHaveLength(500);
    c.pause();
    c.receive(parseMidi([0xc0, 6], "simulator", 90000)!);
    expect(c.getSnapshot().events).toHaveLength(500);
    expect(c.getSnapshot().events.at(-1)?.number).toBe(5);
  });
  it("valida importação, versão, faixa e colisões", () => {
    const p = defaultProfile();
    expect(validateProfile(p)).toEqual(p);
    expect(() => validateProfile({ ...p, schemaVersion: 2 })).toThrow();
    expect(() =>
      validateProfile({ ...p, mappings: [{ ...p.mappings[0], channel: 16 }] }),
    ).toThrow();
    expect(() =>
      validateProfile({
        ...p,
        mappings: [p.mappings[0], { ...p.mappings[0], id: "duplicate" }],
      }),
    ).toThrow();
    expect(() =>
      validateProfile({
        ...p,
        mappings: [{ ...p.mappings[0], debounceMs: 501 }],
      }),
    ).toThrow();
  });
  it("reporta quota e armazenamento corrompido", () => {
    localStorage.setItem(PROFILE_KEY, "bad");
    const c = new MidiController(vi.fn());
    expect(c.getSnapshot().message).toContain("Não foi possível ler");
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    c.createProfile();
    expect(c.getSnapshot().message).toContain("Não foi possível salvar");
  });
});
