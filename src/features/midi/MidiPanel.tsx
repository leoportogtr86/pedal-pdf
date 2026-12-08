import { useState, useSyncExternalStore } from "react";
import { Cable, Radio, SlidersHorizontal } from "lucide-react";
import { MidiController } from "../../application/MidiController";
import {
  actionLabels,
  actions,
  hex,
  type Action,
  type Trigger,
} from "../../domain/midi/types";
import { conflicts } from "../../domain/midi/matcher";
import { download } from "../../shared/download";
import { Simulator } from "./Simulator";
import { Monitor } from "./Monitor";
export function MidiPanel({
  controller,
  hidden = false,
}: {
  controller: MidiController;
  hidden?: boolean;
}) {
  const state = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
  );
  const profile = state.profiles[0];
  const [action, setAction] = useState<Action>("NEXT_PAGE");
  const [trigger, setTrigger] = useState<Trigger | "auto">("auto");
  const [debounce, setDebounce] = useState(100);
  const [value, setValue] = useState(127);
  const [threshold, setThreshold] = useState(64);
  const candidate = controller.candidate(
    trigger === "auto"
      ? state.learn?.event?.kind === "cc"
        ? "rising"
        : "any"
      : trigger,
    debounce,
    value,
    threshold,
  );
  const collisions = candidate
    ? profile.mappings.filter((m) => conflicts(candidate, m))
    : [];
  const missing = [...new Set(profile.mappings.map((m) => m.portId))].filter(
    (id) => id !== "simulator" && !state.ports.some((p) => p.id === id),
  );
  return (
    <aside hidden={hidden} className="sidebar" aria-label="Controles MIDI">
      <div className="sidebar-heading">
        <h2>Central de controle</h2>
        <span className="dot" /> LOCAL
      </div>
      <section>
        <div className="section-title">
          <h2>
            <Cable size={17} /> Entradas MIDI
          </h2>
          <span className="tag">
            {state.connected ? "AUTORIZADO" : "OPCIONAL"}
          </span>
        </div>
        <p className="muted small">
          Conecte seu controlador e selecione a porta de entrada.
        </p>
        <button
          className="primary full"
          onClick={() =>
            state.connected
              ? controller.disconnect()
              : void controller.connect()
          }
        >
          {state.connected ? "Desconectar MIDI" : "Conectar MIDI"}
        </button>
        {state.connected && !state.ports.length && (
          <p className="notice">
            Nenhuma entrada MIDI encontrada. Verifique cabo de dados, drivers e
            conexão USB.
          </p>
        )}
        {state.ports.map((p) => (
          <label className="port" key={p.id}>
            <input
              type="checkbox"
              disabled={p.state !== "connected"}
              checked={p.selected}
              onChange={(e) => {
                controller.web.select(p.id, e.target.checked);
                controller.rememberPorts();
              }}
            />
            <span>
              {p.manufacturer} {p.name}
              <small>
                {p.state === "connected" ? "Conectada" : "Desconectada"} ·{" "}
                {p.id}
              </small>
            </span>
          </label>
        ))}
        {state.ports.some((p) => p.selected) &&
          !state.events.some((event) =>
            state.ports.some((p) => p.selected && p.id === event.portId),
          ) && (
            <p className="notice">
              Entradas selecionadas sem eventos recentes no monitor. Pressione
              um pedal e observe o monitor.
            </p>
          )}
        {missing.map((id) => (
          <label key={id} className="notice">
            Porta ausente: {profile.deviceHints[id]?.name ?? id}. Confirme uma
            nova entrada:
            <select
              aria-label={`Reassociar ${id}`}
              value=""
              onChange={(e) => {
                if (e.target.value) controller.rebindPort(id, e.target.value);
              }}
            >
              <option value="">Escolher porta…</option>
              {state.ports
                .filter((p) => p.state === "connected")
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.manufacturer} · {p.id}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </section>
      <section>
        <div className="section-title">
          <h2>
            <SlidersHorizontal size={17} /> Perfis e MIDI Learn
          </h2>
        </div>
        <label>
          Perfil ativo
          <select
            value={profile.id}
            onChange={(e) => controller.selectProfile(e.target.value)}
          >
            {state.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nome do perfil
          <input
            maxLength={100}
            value={profile.name}
            onChange={(e) => {
              if (e.target.value.trim())
                controller.commitProfile({ ...profile, name: e.target.value });
            }}
          />
        </label>
        <div className="button-row">
          <button onClick={() => controller.createProfile()}>Novo</button>
          <button
            onClick={() =>
              download("pedalpdf-perfil.json", JSON.stringify(profile, null, 2))
            }
          >
            Exportar
          </button>
          <label className="button">
            Importar
            <input
              className="sr-only"
              type="file"
              accept="application/json,.json"
              aria-label="Importar perfil"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  if (file.size > 1_000_000)
                    throw new Error("Perfil muito grande. Limite: 1 MB.");
                  controller.importProfile(JSON.parse(await file.text()));
                } catch (error) {
                  controller.notify(
                    error instanceof Error ? error.message : "JSON inválido.",
                  );
                }
                e.target.value = "";
              }}
            />
          </label>
          <button
            onClick={() => {
              if (
                window.confirm(
                  "Excluir o perfil ativo? O último será substituído pelo perfil de demonstração.",
                )
              )
                controller.deleteProfile();
            }}
          >
            Excluir
          </button>
        </div>
        <div className="learn-box">
          <label>
            Ação a aprender
            <select
              value={action}
              disabled={!!state.learn}
              onChange={(e) => setAction(e.target.value as Action)}
            >
              {actions.map((a) => (
                <option value={a} key={a}>
                  {actionLabels[a]}
                </option>
              ))}
            </select>
          </label>
          {!state.learn ? (
            <button
              className="full"
              onClick={() => {
                setTrigger("auto");
                controller.learn(action);
              }}
            >
              <Radio size={16} /> Aprender controle
            </button>
          ) : (
            <>
              <p role="status">
                {state.learn.event
                  ? `${state.learn.event.kind} · canal ${state.learn.event.channel + 1} · ${hex(state.learn.event.raw)}`
                  : "Pressione o controle… (15 s)"}
              </p>
              {state.learn.event && (
                <>
                  <label>
                    Disparo
                    <select
                      value={trigger}
                      onChange={(e) =>
                        setTrigger(e.target.value as Trigger | "auto")
                      }
                    >
                      <option value="auto">
                        Automático (CC: rising; demais: any)
                      </option>
                      {["any", "exact", "rising", "falling", "toggle"].map(
                        (t) => (
                          <option key={t}>{t}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <div className="form-grid">
                    <label>
                      Debounce (ms)
                      <input
                        type="number"
                        min="0"
                        max="500"
                        value={debounce}
                        onChange={(e) =>
                          setDebounce(
                            Math.max(0, Math.min(500, +e.target.value)),
                          )
                        }
                      />
                    </label>
                    <label>
                      Limiar
                      <input
                        type="number"
                        min="0"
                        max="127"
                        value={threshold}
                        onChange={(e) =>
                          setThreshold(
                            Math.max(0, Math.min(127, +e.target.value)),
                          )
                        }
                      />
                    </label>
                    {trigger === "exact" && (
                      <label>
                        Valor exato
                        <input
                          type="number"
                          min="0"
                          max="127"
                          value={value}
                          onChange={(e) =>
                            setValue(
                              Math.max(0, Math.min(127, +e.target.value)),
                            )
                          }
                        />
                      </label>
                    )}
                  </div>
                  {state.learn.event.kind === "cc" && (
                    <p className="notice">
                      Rising precisa de release para rearmar. Se o pedal só
                      envia pressão, use exact ou any.
                    </p>
                  )}
                  {collisions.length > 0 && (
                    <p role="alert" className="notice">
                      Conflito com:{" "}
                      {collisions.map((m) => actionLabels[m.action]).join(", ")}
                      . Substituir remove esses mapeamentos.
                    </p>
                  )}
                  <button
                    className="primary full"
                    onClick={() => {
                      if (candidate)
                        controller.saveMapping(
                          candidate,
                          collisions.length > 0,
                        );
                    }}
                  >
                    {collisions.length
                      ? "Substituir conflito e confirmar"
                      : "Confirmar mapeamento"}
                  </button>
                </>
              )}
              <button className="full" onClick={() => controller.cancelLearn()}>
                Cancelar aprendizado
              </button>
            </>
          )}
        </div>
        <ul className="mapping-list">
          {profile.mappings.map((m) => (
            <li key={m.id}>
              <div>
                <strong>{actionLabels[m.action]}</strong>
                <small>
                  {m.portId} · {m.kind} {m.number} · canal{" "}
                  {m.channel === "any" ? "todos" : m.channel + 1} · {m.trigger}{" "}
                  · {m.debounceMs} ms
                </small>
              </div>
              <button
                aria-label={`Editar ${actionLabels[m.action]}`}
                onClick={() => {
                  setAction(m.action);
                  setTrigger(m.trigger);
                  setDebounce(m.debounceMs);
                  setValue(m.value ?? 127);
                  setThreshold(m.threshold ?? 64);
                  controller.learn(m.action, m.id);
                }}
              >
                Editar
              </button>
              <button
                aria-label={`Remover ${actionLabels[m.action]}`}
                onClick={() => controller.removeMapping(m.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        {!profile.mappings.length && (
          <p className="muted small">
            Nenhum mapeamento. Escolha uma ação e aprenda um controle.
          </p>
        )}
      </section>
      <Simulator adapter={controller.simulator} />
      <Monitor
        events={state.events}
        paused={state.paused}
        pause={() => controller.pause()}
        clear={() => controller.clear()}
        notify={(m) => controller.notify(m)}
      />
    </aside>
  );
}
