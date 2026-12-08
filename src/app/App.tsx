import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileUp,
  Maximize,
  RotateCw,
  Settings2,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useViewer } from "./store";
import { MidiController } from "../application/MidiController";
import { MidiPanel } from "../features/midi/MidiPanel";
import { Viewer } from "../features/viewer/Viewer";
import type { Action } from "../domain/midi/types";
function dispatch(action: Action) {
  if (action === "SCROLL_DOWN" || action === "SCROLL_UP")
    window.dispatchEvent(
      new CustomEvent("pedalpdf:scroll", {
        detail: action === "SCROLL_DOWN" ? 240 : -240,
      }),
    );
  else useViewer.getState().dispatch(action);
}
export function App() {
  const [controller] = useState(() => new MidiController(dispatch));
  const midi = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
  );
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [panel, setPanel] = useState(true);
  const state = useViewer();
  const { page, pages, stage, zoom, rotation, fit } = state;
  const report = useCallback((message: string) => setError(message), []);
  useEffect(() => {
    controller.start();
    return () => controller.stop();
  }, [controller]);
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (useViewer.getState().stage) dispatch("TOGGLE_STAGE_MODE");
        controller.cancelLearn();
        return;
      }
      if (
        (e.target instanceof HTMLElement &&
          e.target.closest(
            'input,select,textarea,button,[contenteditable="true"]',
          )) ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        !!controller.getSnapshot().learn
      )
        return;
      const map: Record<string, Action> = {
        ArrowRight: "NEXT_PAGE",
        PageDown: "NEXT_PAGE",
        " ": "NEXT_PAGE",
        ArrowLeft: "PREVIOUS_PAGE",
        PageUp: "PREVIOUS_PAGE",
        Home: "FIRST_PAGE",
        End: "LAST_PAGE",
        ArrowDown: "SCROLL_DOWN",
        ArrowUp: "SCROLL_UP",
        "+": "ZOOM_IN",
        "-": "ZOOM_OUT",
      };
      const action = map[e.key];
      if (action) {
        e.preventDefault();
        dispatch(action);
      }
    };
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, [controller]);
  const runAction = (action: Action) => {
    if (!controller.getSnapshot().learn) dispatch(action);
  };
  const open = (f: File) => {
    setError("");
    setFile(f);
  };
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setError("Tela cheia não disponível. Use o modo palco.");
    }
  };
  return (
    <div className={`app ${stage ? "stage" : ""}`}>
      <header className="app-header">
        <a className="brand" href="/" aria-label="PedalPDF início">
          <span className="brand-icon">
            <BookOpen size={24} />
          </span>
          <span>
            Pedal<span className="accent">PDF</span>
            <small>LEITOR PARA QUEM TOCA</small>
          </span>
        </a>
        <div className="header-right">
          <span className="connection">
            <i
              className={
                midi.ports.some((p) => p.selected && p.state === "connected")
                  ? "connected"
                  : ""
              }
            />
            {midi.ports.some((p) => p.selected && p.state === "connected")
              ? "Entrada MIDI ativa"
              : "MIDI opcional"}
          </span>
          <button
            aria-label="Mostrar controles MIDI"
            aria-expanded={panel}
            onClick={() => setPanel((p) => !p)}
          >
            <Settings2 size={18} />
            <span>Controles</span>
          </button>
        </div>
      </header>
      <div className="workspace">
        <main className="reader">
          <div className="document-header">
            <div>
              <span className="eyebrow">ESTANTE LOCAL / LEITOR</span>
              <h2>{state.documentName || "Pronto para o próximo ensaio"}</h2>
            </div>
            <label className="button">
              <FileUp size={17} />
              <span>Trocar PDF</span>
              <input
                className="sr-only"
                type="file"
                accept="application/pdf,.pdf"
                aria-label="Trocar PDF"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) open(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <div
            className="viewer-toolbar"
            role="toolbar"
            aria-label="Controles do PDF"
          >
            <div className="button-row">
              <button
                aria-label="Primeira página"
                disabled={!pages || page === 1}
                onClick={() => runAction("FIRST_PAGE")}
              >
                <ChevronsLeft size={18} />
              </button>
              <button
                aria-label="Página anterior"
                disabled={!pages || page === 1}
                onClick={() => runAction("PREVIOUS_PAGE")}
              >
                <ChevronLeft size={20} />
              </button>
              <span className="page-indicator" data-testid="page-indicator">
                {pages ? page : "–"} <span>/ {pages || "–"}</span>
              </span>
              <button
                aria-label="Próxima página"
                disabled={!pages || page === pages}
                onClick={() => runAction("NEXT_PAGE")}
              >
                <ChevronRight size={20} />
              </button>
              <button
                aria-label="Última página"
                disabled={!pages || page === pages}
                onClick={() => runAction("LAST_PAGE")}
              >
                <ChevronsRight size={18} />
              </button>
            </div>
            <div className="button-row zoom-controls">
              <button
                aria-label="Diminuir zoom"
                disabled={!pages}
                onClick={() => runAction("ZOOM_OUT")}
              >
                <ZoomOut size={18} />
              </button>
              <span>
                {fit === "manual" ? `${Math.round(zoom * 100)}%` : "Ajustado"}
              </span>
              <button
                aria-label="Aumentar zoom"
                disabled={!pages}
                onClick={() => runAction("ZOOM_IN")}
              >
                <ZoomIn size={18} />
              </button>
              <select
                aria-label="Ajuste do PDF"
                value={fit}
                onChange={(e) => state.setFit(e.target.value as typeof fit)}
              >
                <option value="height">Ajustar altura</option>
                <option value="width">Ajustar largura</option>
                <option value="manual">Zoom manual</option>
              </select>
              <button
                aria-label={`Girar PDF (${rotation} graus)`}
                disabled={!pages}
                onClick={() => state.rotate()}
              >
                <RotateCw size={17} />
              </button>
            </div>
            <div className="button-row">
              <button
                aria-label="Tela cheia nativa"
                onClick={() => void fullscreen()}
              >
                <Maximize size={17} />
              </button>
              <button
                className={stage ? "primary" : ""}
                onClick={() => runAction("TOGGLE_STAGE_MODE")}
              >
                {stage ? "Sair do palco" : "Modo palco"}
              </button>
            </div>
          </div>
          {error && (
            <div className="error" role="alert">
              {error}
              <button aria-label="Fechar erro" onClick={() => setError("")}>
                ×
              </button>
            </div>
          )}
          <Viewer file={file} onOpen={open} onError={report} />
          <footer className="reader-footer">
            <span>
              <ShieldCheck size={14} /> Arquivo local · sem upload
            </span>
            <span>← → páginas · espaço avança · Esc sai do palco</span>
          </footer>
        </main>
        <MidiPanel controller={controller} hidden={!panel || stage} />
      </div>
      <div className="global-status" role="status">
        {midi.message ||
          "Dica: use o simulador A/B/C/D para experimentar sem hardware."}
      </div>
    </div>
  );
}
