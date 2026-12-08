import { useState } from "react";
import { Activity } from "lucide-react";
import { hex, type MidiEvent } from "../../domain/midi/types";
import { download } from "../../shared/download";
export function Monitor({
  events,
  paused,
  pause,
  clear,
  notify,
}: {
  events: MidiEvent[];
  paused: boolean;
  pause: () => void;
  clear: () => void;
  notify: (message: string) => void;
}) {
  const [port, setPort] = useState("");
  const [channel, setChannel] = useState("");
  const [kind, setKind] = useState("");
  const filtered = events.filter(
    (e) =>
      (!port || e.portId === port) &&
      (!channel || e.channel === +channel - 1) &&
      (!kind || e.kind === kind),
  );
  const json = () => JSON.stringify(filtered, null, 2);
  return (
    <section>
      <div className="section-title">
        <h2>
          <Activity size={17} /> Monitor MIDI
        </h2>
        <span className="tag">{events.length}/500</span>
      </div>
      <div className="form-grid">
        <label>
          Dispositivo
          <select value={port} onChange={(e) => setPort(e.target.value)}>
            <option value="">Todos</option>
            {[...new Set(events.map((e) => e.portId))].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Canal do monitor
          <select value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="">Todos</option>
            {Array.from({ length: 16 }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </select>
        </label>
        <label>
          Tipo
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Todos</option>
            {["pc", "cc", "noteOn", "noteOff"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="button-row">
        <button onClick={pause}>{paused ? "Retomar" : "Pausar"}</button>
        <button onClick={clear}>Limpar</button>
        <button onClick={() => download("pedalpdf-monitor.json", json())}>
          JSON
        </button>
        <button
          onClick={() =>
            download(
              "pedalpdf-monitor.csv",
              "timestamp,portId,kind,channel,number,value,hex\n" +
                filtered
                  .map((e) =>
                    [
                      e.timestamp,
                      `"${e.portId.replaceAll('"', '""')}"`,
                      e.kind,
                      e.channel + 1,
                      e.number,
                      e.value ?? "",
                      hex(e.raw),
                    ].join(","),
                  )
                  .join("\n"),
              "text/csv",
            )
          }
        >
          CSV
        </button>
        <button
          onClick={() =>
            void navigator.clipboard?.writeText(json()).then(
              () => notify("Monitor copiado."),
              () => notify("Não foi possível copiar. Exporte JSON."),
            )
          }
        >
          Copiar
        </button>
      </div>
      <div className="event-log" role="log" aria-label="Eventos MIDI">
        {filtered.length ? (
          filtered
            .slice()
            .reverse()
            .map((e, i) => (
              <div className="event" key={`${e.timestamp}-${i}`}>
                <span>
                  {(e.timestamp / 1000).toFixed(3)}s · {e.portId} · canal{" "}
                  {e.channel + 1}
                </span>
                <code>{hex(e.raw)}</code>
                <span>
                  {e.kind} {e.number}
                  {e.value !== undefined ? ` · ${e.value}` : ""}
                </span>
              </div>
            ))
        ) : (
          <p className="muted">Aguardando eventos das entradas selecionadas.</p>
        )}
      </div>
      {paused && (
        <p className="notice">
          Monitor pausado; ações e MIDI Learn continuam ativos.
        </p>
      )}
    </section>
  );
}
