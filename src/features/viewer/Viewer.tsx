import { useEffect, useRef, useState, type DragEvent } from "react";
import { FileUp, Music2 } from "lucide-react";
import {
  PdfJsEngine,
  type PasswordRequest,
} from "../../infrastructure/pdf/PdfJsEngine";
import { useViewer } from "../../app/store";
export function Viewer({
  file,
  onOpen,
  onError,
}: {
  file: File | null;
  onOpen: (file: File) => void;
  onError: (message: string) => void;
}) {
  const [engine] = useState(() => new PdfJsEngine());
  const canvas = useRef<HTMLCanvasElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 800 });
  const [password, setPassword] = useState<PasswordRequest | null>(null);
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [rendering, setRendering] = useState(false);
  const { page, pages, zoom, rotation, fit, setDocument } = useViewer();
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!file) return;
    let active = true;
    // Estado de carregamento sincronizado com o lifecycle do motor externo.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBusy(true);
    setDocument("", 0);
    if (canvas.current) {
      canvas.current.width = 0;
      delete canvas.current.dataset.page;
    }
    void engine
      .open(file, (request) => {
        if (active) setPassword(request);
      })
      .then((pages) => {
        if (active && pages) {
          setDocument(file.name, pages);
          onError("");
        }
      })
      .catch((error) => {
        if (active)
          onError(
            `Não foi possível abrir o PDF. ${error instanceof Error ? error.message : ""}`,
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
      engine.dispose();
    };
  }, [file, engine, setDocument, onError]);
  useEffect(() => {
    if (!pages || !canvas.current) return;
    let active = true;
    setRendering(true);
    container.current?.scrollTo(0, 0);
    void engine
      .render(
        canvas.current,
        page,
        zoom,
        rotation,
        fit,
        size.width,
        size.height,
      )
      .catch((error) => {
        if (active) onError(`Falha na renderização: ${String(error)}`);
      })
      .finally(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
      engine.cancelRender();
    };
  }, [engine, page, pages, zoom, rotation, fit, size, onError]);
  useEffect(() => {
    const node = container.current;
    const scroll = (e: Event) =>
      node?.scrollBy({
        top: (e as CustomEvent<number>).detail,
        behavior: "smooth",
      });
    window.addEventListener("pedalpdf:scroll", scroll);
    return () => window.removeEventListener("pedalpdf:scroll", scroll);
  }, []);
  const drop = (e: DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) onOpen(f);
  };
  return (
    <div
      className="document-space"
      ref={container}
      onDragOver={(e) => e.preventDefault()}
      onDrop={drop}
      aria-label="Área do documento"
      tabIndex={0}
      aria-busy={busy || rendering}
    >
      {!file && !pages && (
        <div className="empty-state">
          <div className="empty-icon">
            <Music2 size={42} />
          </div>
          <span className="eyebrow">SEU REPERTÓRIO. SEU TEMPO.</span>
          <h1>
            As mãos na música.
            <br />
            Os pés na próxima página.
          </h1>
          <p>
            Abra uma partitura ou cifra em PDF.
            <br />
            Navegue com teclado, toque ou seu controlador MIDI.
          </p>
          <label className="button primary">
            <FileUp size={18} /> Abrir PDF local
            <input
              className="sr-only"
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Abrir PDF"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onOpen(f);
                e.target.value = "";
              }}
            />
          </label>
          <span className="muted small">
            Ou arraste um arquivo aqui · até 100 MiB
          </span>
          <p className="privacy">100% local. Seu PDF fica neste dispositivo.</p>
        </div>
      )}
      {busy && (
        <p className="loading" role="status">
          Abrindo PDF…
        </p>
      )}
      {pages > 0 && (
        <span className="sr-only" role="status">
          Página {page} de {pages}
        </span>
      )}
      <canvas
        ref={canvas}
        className={
          pages && !rendering ? "pdf-canvas" : "pdf-canvas hidden-canvas"
        }
        aria-label={`PDF: página ${page} de ${pages}`}
        role="img"
      />
      {pages > 0 && rendering && (
        <p className="loading" role="status">
          Renderizando página {page}…
        </p>
      )}
      {password && (
        <div className="modal-backdrop">
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-title"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                password.cancel();
                setSecret("");
                setPassword(null);
              }
              if (e.key === "Tab") {
                const nodes = Array.from(
                  e.currentTarget.querySelectorAll<HTMLElement>("input,button"),
                );
                const first = nodes[0],
                  last = nodes[nodes.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                  e.preventDefault();
                  last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                  e.preventDefault();
                  first.focus();
                }
              }
            }}
            onSubmit={(e) => {
              e.preventDefault();
              password.submit(secret);
              setSecret("");
            }}
          >
            <h2 id="password-title">
              {password.reason === 2
                ? "Senha incorreta. Tente novamente."
                : "PDF protegido por senha"}
            </h2>
            <label>
              Senha do PDF
              <input
                autoFocus
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
              />
            </label>
            <button className="primary" type="submit">
              Abrir documento
            </button>
            <button
              type="button"
              onClick={() => {
                password.cancel();
                setSecret("");
                setPassword(null);
              }}
            >
              Cancelar senha
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
