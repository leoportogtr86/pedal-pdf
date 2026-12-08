import { expect, it, vi } from "vitest";
import { cpus, platform, arch } from "node:os";
import { MidiController } from "../application/MidiController";
import { parseMidi } from "../domain/midi/parser";
import { applyAction } from "../domain/viewer/actions";
it("mede despacho lógico separado da renderização", () => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
  let state = { page: 1, pages: 100000, zoom: 1, stage: false };
  const controller = new MidiController((action) => {
    state = applyAction(state, action);
  });
  const times: number[] = [];
  for (let i = 0; i < 10000; i++) {
    const start = performance.now();
    controller.receive(parseMidi([0xc0, 5], "simulator", i * 101)!);
    times.push(performance.now() - start);
  }
  const p95 = times.slice(1000).sort((a, b) => a - b)[Math.floor(9000 * 0.95)];
  console.log(
    JSON.stringify({
      benchmark: "parse→monitor/matcher→ação",
      samples: 9000,
      warmup: 1000,
      p95Ms: p95,
      node: process.version,
      os: platform(),
      arch: arch(),
      cpu: cpus()[0]?.model,
    }),
  );
  expect(state.page).toBe(10001);
  expect(controller.getSnapshot().events).toHaveLength(500);
  vi.unstubAllGlobals();
});
