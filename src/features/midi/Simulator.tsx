import { useState } from "react";
import { FlaskConical } from "lucide-react";
import type { SimulatorAdapter } from "../../infrastructure/midi/SimulatorAdapter";
type Pad = {
  kind: "pc" | "cc" | "note";
  number: number;
  channel: number;
  press: number;
  release: number;
};
export function Simulator({ adapter }: { adapter: SimulatorAdapter }) {
  const [pads, setPads] = useState<Pad[]>(
    [5, 6, 7, 8].map((number) => ({
      kind: "pc",
      number,
      channel: 0,
      press: 127,
      release: 0,
    })),
  );
  const [editing, setEditing] = useState(0);
  const pad = pads[editing];
  const change = (patch: Partial<Pad>) =>
    setPads((p) => p.map((v, i) => (i === editing ? { ...v, ...patch } : v)));
  const emit = (i: number, release = false) => {
    const p = pads[i];
    if (p.kind === "pc") {
      if (!release) adapter.emit([0xc0 + p.channel, p.number]);
    } else
      adapter.emit([
        (p.kind === "cc" ? 0xb0 : release ? 0x80 : 0x90) + p.channel,
        p.number,
        release ? p.release : p.press,
      ]);
  };
  return (
    <section aria-labelledby="sim-title">
      <div className="section-title">
        <h2 id="sim-title">
          <FlaskConical size={17} /> Simulador
        </h2>
        <span className="tag">VIRTUAL</span>
      </div>
      <p className="muted small">
        Mensagens sintéticas. Não representa uma pedaleira real.
      </p>
      <div className="pads">
        {pads.map((p, i) => (
          <button
            key={i}
            aria-label={`Pedal ${"ABCD"[i]}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              emit(i);
            }}
            onPointerUp={() => emit(i, true)}
            onPointerCancel={() => emit(i, true)}
            onClick={(e) => {
              if (e.detail === 0) {
                emit(i);
                emit(i, true);
              }
            }}
          >
            <strong>{"ABCD"[i]}</strong>
            <span>
              {p.kind.toUpperCase()} {p.number}
            </span>
          </button>
        ))}
      </div>
      <details>
        <summary>Configurar mensagens</summary>
        <div className="form-grid">
          <label>
            Pedal
            <select
              value={editing}
              onChange={(e) => setEditing(+e.target.value)}
            >
              {pads.map((_, i) => (
                <option value={i} key={i}>
                  {"ABCD"[i]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Mensagem
            <select
              aria-label="Mensagem"
              value={pad.kind}
              onChange={(e) => change({ kind: e.target.value as Pad["kind"] })}
            >
              <option value="pc">Program Change</option>
              <option value="cc">Control Change</option>
              <option value="note">Note On / Off</option>
            </select>
          </label>
          <label>
            Número
            <input
              type="number"
              min="0"
              max="127"
              value={pad.number}
              onChange={(e) =>
                change({ number: Math.max(0, Math.min(127, +e.target.value)) })
              }
            />
          </label>
          <label>
            Canal
            <input
              type="number"
              min="1"
              max="16"
              value={pad.channel + 1}
              onChange={(e) =>
                change({
                  channel: Math.max(0, Math.min(15, +e.target.value - 1)),
                })
              }
            />
          </label>
          {pad.kind !== "pc" && (
            <>
              <label>
                Pressão
                <input
                  type="number"
                  min="0"
                  max="127"
                  value={pad.press}
                  onChange={(e) =>
                    change({
                      press: Math.max(0, Math.min(127, +e.target.value)),
                    })
                  }
                />
              </label>
              <label>
                Soltura
                <input
                  type="number"
                  min="0"
                  max="127"
                  value={pad.release}
                  onChange={(e) =>
                    change({
                      release: Math.max(0, Math.min(127, +e.target.value)),
                    })
                  }
                />
              </label>
              <button onClick={() => emit(editing)}>Enviar pressão</button>
              <button onClick={() => emit(editing, true)}>
                Enviar soltura
              </button>
            </>
          )}
        </div>
      </details>
    </section>
  );
}
