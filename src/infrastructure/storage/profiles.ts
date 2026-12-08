import { actions, type Mapping } from "../../domain/midi/types";
import { conflicts } from "../../domain/midi/matcher";
export interface Profile {
  schemaVersion: 1;
  id: string;
  name: string;
  deviceHints: Record<string, { name: string; manufacturer: string }>;
  mappings: Mapping[];
}
const integer = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
export function validateProfile(value: unknown): Profile {
  if (!value || typeof value !== "object") throw new Error("Perfil inválido.");
  const p = value as Record<string, unknown>;
  if (
    p.schemaVersion !== 1 ||
    typeof p.id !== "string" ||
    !p.id ||
    p.id.length > 200 ||
    typeof p.name !== "string" ||
    !p.name.trim() ||
    p.name.length > 100 ||
    !Array.isArray(p.mappings) ||
    p.mappings.length > 200
  )
    throw new Error("Perfil: versão, nome ou lista de mapeamentos inválidos.");
  const mappings: Mapping[] = [];
  for (const value of p.mappings) {
    if (!value || typeof value !== "object")
      throw new Error("Mapeamento inválido.");
    const m = value as Mapping;
    if (
      typeof m.id !== "string" ||
      !m.id ||
      m.id.length > 200 ||
      mappings.some((x) => x.id === m.id) ||
      typeof m.portId !== "string" ||
      !m.portId ||
      m.portId.length > 500 ||
      !(m.channel === "any" || integer(m.channel, 0, 15)) ||
      !["noteOn", "noteOff", "cc", "pc"].includes(m.kind) ||
      !integer(m.number, 0, 127) ||
      !actions.includes(m.action) ||
      !["any", "exact", "rising", "falling", "toggle"].includes(m.trigger) ||
      !integer(m.debounceMs, 0, 500) ||
      (m.value !== undefined && !integer(m.value, 0, 127)) ||
      (m.threshold !== undefined && !integer(m.threshold, 0, 127)) ||
      (m.trigger === "exact" && m.value === undefined)
    )
      throw new Error("Mapeamento: porta, canal, ação ou valores inválidos.");
    if (mappings.some((other) => conflicts(m, other)))
      throw new Error("O perfil contém mapeamentos em conflito.");
    mappings.push({
      id: m.id,
      portId: m.portId,
      channel: m.channel,
      kind: m.kind,
      number: m.number,
      action: m.action,
      trigger: m.trigger,
      debounceMs: m.debounceMs,
      ...(m.value === undefined ? {} : { value: m.value }),
      ...(m.threshold === undefined ? {} : { threshold: m.threshold }),
    });
  }
  const deviceHints: Profile["deviceHints"] = {};
  if (p.deviceHints && typeof p.deviceHints === "object")
    for (const [id, hint] of Object.entries(p.deviceHints)) {
      if (
        hint &&
        typeof hint === "object" &&
        typeof hint.name === "string" &&
        typeof hint.manufacturer === "string"
      )
        Object.defineProperty(deviceHints, id, {
          value: {
            name: hint.name.slice(0, 200),
            manufacturer: hint.manufacturer.slice(0, 200),
          },
          enumerable: true,
        });
    }
  return {
    schemaVersion: 1,
    id: p.id,
    name: p.name.trim(),
    mappings,
    deviceHints,
  };
}
export function defaultProfile(): Profile {
  return {
    schemaVersion: 1,
    id: crypto.randomUUID(),
    name: "Ensaio • Simulador",
    deviceHints: {},
    mappings: [
      {
        id: "demo-next",
        portId: "simulator",
        channel: 0,
        kind: "pc",
        number: 5,
        action: "NEXT_PAGE",
        trigger: "any",
        debounceMs: 100,
      },
      {
        id: "demo-prev",
        portId: "simulator",
        channel: 0,
        kind: "pc",
        number: 6,
        action: "PREVIOUS_PAGE",
        trigger: "any",
        debounceMs: 100,
      },
      {
        id: "demo-first",
        portId: "simulator",
        channel: 0,
        kind: "pc",
        number: 7,
        action: "FIRST_PAGE",
        trigger: "any",
        debounceMs: 100,
      },
      {
        id: "demo-stage",
        portId: "simulator",
        channel: 0,
        kind: "pc",
        number: 8,
        action: "TOGGLE_STAGE_MODE",
        trigger: "any",
        debounceMs: 100,
      },
    ],
  };
}
export const PROFILE_KEY = "pedalpdf.profiles.v1";
export function loadProfiles(): { profiles: Profile[]; error: string } {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { profiles: [defaultProfile()], error: "" };
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || !data.length || data.length > 50)
      throw new Error();
    const profiles = data.map(validateProfile);
    if (new Set(profiles.map((p) => p.id)).size !== profiles.length)
      throw new Error();
    return { profiles, error: "" };
  } catch {
    return {
      profiles: [defaultProfile()],
      error:
        "Não foi possível ler os perfis salvos. Exporte seus dados antes de substituir o armazenamento.",
    };
  }
}
export function saveProfiles(profiles: Profile[]) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profiles));
    return "";
  } catch {
    return "Não foi possível salvar o perfil (armazenamento indisponível ou cheio). Exporte o JSON.";
  }
}
