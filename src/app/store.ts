import { create } from "zustand";
import { applyAction, type ViewerState } from "../domain/viewer/actions";
import type { Action } from "../domain/midi/types";
interface Store extends ViewerState {
  fit: "width" | "height" | "manual";
  rotation: number;
  documentName: string;
  setDocument: (name: string, pages: number) => void;
  dispatch: (action: Action) => void;
  setFit: (fit: Store["fit"]) => void;
  rotate: () => void;
}
export const useViewer = create<Store>((set) => ({
  page: 1,
  pages: 0,
  zoom: 1,
  stage: false,
  fit: "height",
  rotation: 0,
  documentName: "",
  setDocument: (documentName, pages) =>
    set({ documentName, pages, page: 1, rotation: 0, zoom: 1, fit: "height" }),
  dispatch: (action) =>
    set((s) => ({
      ...applyAction(s, action),
      ...(action === "ZOOM_IN" || action === "ZOOM_OUT"
        ? { fit: "manual" as const }
        : {}),
    })),
  setFit: (fit) => set({ fit }),
  rotate: () => set((s) => ({ rotation: (s.rotation + 90) % 360 })),
}));
