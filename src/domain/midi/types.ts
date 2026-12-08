export const actions = [
  "NEXT_PAGE",
  "PREVIOUS_PAGE",
  "FIRST_PAGE",
  "LAST_PAGE",
  "SCROLL_UP",
  "SCROLL_DOWN",
  "TOGGLE_STAGE_MODE",
  "ZOOM_IN",
  "ZOOM_OUT",
] as const;
export type Action = (typeof actions)[number];
export const actionLabels: Record<Action, string> = {
  NEXT_PAGE: "Próxima página",
  PREVIOUS_PAGE: "Página anterior",
  FIRST_PAGE: "Primeira página",
  LAST_PAGE: "Última página",
  SCROLL_UP: "Rolar para cima",
  SCROLL_DOWN: "Rolar para baixo",
  TOGGLE_STAGE_MODE: "Alternar modo palco",
  ZOOM_IN: "Aumentar zoom",
  ZOOM_OUT: "Diminuir zoom",
};
export type MidiKind = "noteOn" | "noteOff" | "cc" | "pc";
export interface MidiEvent {
  portId: string;
  timestamp: number;
  kind: MidiKind;
  channel: number;
  number: number;
  value?: number;
  raw: readonly number[];
}
export type Trigger = "any" | "exact" | "rising" | "falling" | "toggle";
export interface Mapping {
  id: string;
  portId: string;
  channel: number | "any";
  kind: MidiKind;
  number: number;
  action: Action;
  trigger: Trigger;
  value?: number;
  threshold?: number;
  debounceMs: number;
}
export interface InputAdapter {
  start(): Promise<void>;
  subscribe(fn: (event: MidiEvent) => void): () => void;
  stop(): void;
}
export const hex = (raw: readonly number[]) =>
  raw.map((n) => n.toString(16).toUpperCase().padStart(2, "0")).join(" ");
