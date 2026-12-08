import { statSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
async function openPdf(page: Page) {
  await page.goto("/");
  await page
    .getByLabel("Abrir PDF", { exact: true })
    .setInputFiles("public/fixtures/pedalpdf-demo.pdf");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "1");
}
test("P0/P1: worker real, limites, teclado e simulador PC repetido", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("fake worker"))
      errors.push(m.text());
  });
  await openPdf(page);
  await expect(page).toHaveTitle(/PedalPDF/);
  expect(page.workers().some((w) => w.url().includes("pdf.worker"))).toBe(true);
  await page.getByRole("button", { name: "Pedal A", exact: true }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "2");
  await page.waitForTimeout(120);
  await page.getByRole("button", { name: "Pedal A", exact: true }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "3");
  await expect(
    page.getByRole("button", { name: "Próxima página", exact: true }),
  ).toBeDisabled();
  await page.locator('[aria-label="Área do documento"]').focus();
  await page.keyboard.press("Home");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "1");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "2");
  await page.keyboard.press("Space");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "3");
  expect(errors).toEqual([]);
});
test("MIDI Learn suspende ações, confirma conflito e persiste na recarga", async ({
  page,
}) => {
  await openPdf(page);
  await page.getByLabel("Ação a aprender").selectOption("LAST_PAGE");
  await page
    .getByRole("button", { name: "Aprender controle", exact: true })
    .click();
  await page.getByRole("button", { name: "Pedal A", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Substituir conflito e confirmar" }),
  ).toBeVisible();
  await expect(page.getByTestId("page-indicator")).toHaveText("1 / 3");
  await page
    .getByRole("button", { name: "Substituir conflito e confirmar" })
    .click();
  await page.waitForTimeout(120);
  await page.getByRole("button", { name: "Pedal A", exact: true }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "3");
  await page.reload();
  await page
    .getByLabel("Abrir PDF", { exact: true })
    .setInputFiles("public/fixtures/pedalpdf-demo.pdf");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "1");
  await page.getByRole("button", { name: "Pedal A", exact: true }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "3");
});
test("CC rising e Note On/Off; learn cancelar", async ({ page }) => {
  await openPdf(page);
  await page.getByText("Configurar mensagens", { exact: true }).click();
  await page.getByLabel("Mensagem", { exact: true }).selectOption("cc");
  await page.getByLabel("Número", { exact: true }).fill("20");
  await page
    .getByRole("button", { name: "Aprender controle", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enviar pressão", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirmar mapeamento", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enviar pressão", exact: true })
    .click();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "2");
  await page.waitForTimeout(120);
  await page
    .getByRole("button", { name: "Enviar pressão", exact: true })
    .click();
  await expect(page.getByTestId("page-indicator")).toHaveText("2 / 3");
  await page
    .getByRole("button", { name: "Enviar soltura", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enviar pressão", exact: true })
    .click();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "3");
  await page
    .getByRole("button", { name: "Primeira página", exact: true })
    .click();
  await page.getByLabel("Mensagem", { exact: true }).selectOption("note");
  await page.getByLabel("Número", { exact: true }).fill("60");
  await page
    .getByRole("button", { name: "Aprender controle", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Enviar pressão", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirmar mapeamento", exact: true })
    .click();
  await page.getByRole("button", { name: "Pedal A", exact: true }).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "2");
  await expect(page.getByLabel("Eventos MIDI")).toContainText("noteOff 60");
  await page
    .getByRole("button", { name: "Aprender controle", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Cancelar aprendizado", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Aprender controle", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Modo palco", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Mensagem", { exact: true })).toHaveValue(
    "note",
  );
});
test("render rápido, zoom, rotação, palco e documento inválido", async ({
  page,
}) => {
  await openPdf(page);
  await page.locator('[aria-label="Área do documento"]').focus();
  await page.keyboard.press("End");
  await page.keyboard.press("Home");
  await page.keyboard.press("End");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "3");
  await page
    .getByRole("button", { name: "Aumentar zoom", exact: true })
    .click();
  await expect(page.getByLabel("Ajuste do PDF")).toHaveValue("manual");
  await page
    .getByRole("button", { name: "Girar PDF (0 graus)", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Girar PDF (90 graus)", exact: true }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "3");
  await page.getByRole("button", { name: "Modo palco", exact: true }).click();
  await expect(page.getByLabel("Controles MIDI", { exact: true })).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(
    page.getByLabel("Controles MIDI", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Trocar PDF", { exact: true }).setInputFiles({
    name: "invalido.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not PDF"),
  });
  await expect(page.getByRole("alert")).toContainText("assinatura PDF");
});
test("MIDI negado mantém leitor funcional e importação inválida informa erro", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "requestMIDIAccess", {
      value: async () => {
        throw new DOMException("denied", "NotAllowedError");
      },
      configurable: true,
    }),
  );
  await openPdf(page);
  await page
    .getByRole("button", { name: "Conectar MIDI", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Permissão MIDI negada" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Próxima página", exact: true })
    .click();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "2");
  await page.getByLabel("Importar perfil", { exact: true }).setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"schemaVersion":99}'),
  });
  await expect(
    page.getByRole("status").filter({ hasText: "Perfil:" }),
  ).toBeVisible();
});
test("desktop/mobile: conteúdo, foco, sem overflow global e evidência visual", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /As mãos na música/ }),
  ).toBeVisible();
  await page.screenshot({ path: "/private/tmp/pedalpdf-desktop.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByLabel("Abrir PDF", { exact: true })).toBeAttached();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: "/private/tmp/pedalpdf-mobile.png" });
  await page
    .getByLabel("Abrir PDF", { exact: true })
    .setInputFiles("public/fixtures/pedalpdf-demo.pdf");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "1");
  await page.screenshot({ path: "/private/tmp/pedalpdf-mobile-pdf.png" });
});

test("PDF de uma página e senha: cancelar, senha errada e recuperar", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Abrir PDF", { exact: true })
    .setInputFiles("public/fixtures/single-page.pdf");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "1");
  await expect(page.getByTestId("page-indicator")).toHaveText("1 / 1");
  await expect(
    page.getByRole("button", { name: "Próxima página", exact: true }),
  ).toBeDisabled();
  await page
    .getByLabel("Trocar PDF", { exact: true })
    .setInputFiles("public/fixtures/protected.pdf");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("button", { name: "Cancelar senha", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page
    .getByLabel("Trocar PDF", { exact: true })
    .setInputFiles("public/fixtures/protected.pdf");
  await page.getByLabel("Senha do PDF", { exact: true }).fill("errada");
  await page
    .getByRole("button", { name: "Abrir documento", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Senha incorreta. Tente novamente." }),
  ).toBeVisible();
  await page.getByLabel("Senha do PDF", { exact: true }).fill("palco");
  await page
    .getByRole("button", { name: "Abrir documento", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "1");
  await expect(page.getByTestId("page-indicator")).toHaveText("1 / 1");
});

test("WebMidiAdapter no navegador: seleção explícita, hotplug e StrictMode", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class FakeInput extends EventTarget {
      id = "e2e-input";
      name = "Porta sintética E2E";
      manufacturer = "Teste";
      state = "connected";
      async open() {
        return this;
      }
      async close() {
        return this;
      }
      emit() {
        const e = new Event("midimessage");
        Object.defineProperty(e, "data", { value: Uint8Array.from([0xc0, 5]) });
        this.dispatchEvent(e);
      }
    }
    const input = new FakeInput();
    const access = new EventTarget();
    Object.assign(access, { inputs: new Map([[input.id, input]]) });
    Object.defineProperty(navigator, "requestMIDIAccess", {
      configurable: true,
      value: async (options: { sysex: boolean }) => {
        if (options.sysex !== false) throw new Error("SysEx proibido");
        return access;
      },
    });
    Object.assign(window, {
      testMidi: {
        emit: () => input.emit(),
        connect: (connected: boolean) => {
          input.state = connected ? "connected" : "disconnected";
          access.dispatchEvent(new Event("statechange"));
        },
      },
    });
  });
  await openPdf(page);
  const profile = {
    schemaVersion: 1,
    id: "e2e",
    name: "E2E sintético",
    deviceHints: {},
    mappings: [
      {
        id: "next",
        portId: "e2e-input",
        channel: 0,
        kind: "pc",
        number: 5,
        action: "NEXT_PAGE",
        trigger: "any",
        debounceMs: 100,
      },
    ],
  };
  await page.getByLabel("Importar perfil", { exact: true }).setInputFiles({
    name: "e2e.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(profile)),
  });
  await page
    .getByRole("button", { name: "Conectar MIDI", exact: true })
    .click();
  const emit = () =>
    page.evaluate(() => {
      (window as unknown as { testMidi: { emit: () => void } }).testMidi.emit();
    });
  const connect = (connected: boolean) =>
    page.evaluate((value) => {
      (
        window as unknown as { testMidi: { connect: (c: boolean) => void } }
      ).testMidi.connect(value);
    }, connected);
  await emit();
  await expect(page.getByTestId("page-indicator")).toHaveText("1 / 3");
  await page.getByRole("checkbox").check();
  await emit();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "2");
  await connect(false);
  await expect(page.getByRole("checkbox")).toBeDisabled();
  await emit();
  await expect(page.getByTestId("page-indicator")).toHaveText("2 / 3");
  await connect(true);
  await expect(page.getByRole("checkbox")).toBeEnabled();
  await emit();
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "3");
  await expect(page.getByLabel("Eventos MIDI")).toContainText("pc 5");
});

test("troca rápida de documentos e medição de renderização isolada", async ({
  page,
}) => {
  await openPdf(page);
  await page
    .getByRole("button", { name: "Última página", exact: true })
    .click();
  await page
    .getByLabel("Trocar PDF", { exact: true })
    .setInputFiles("public/fixtures/protected.pdf");
  await page
    .getByLabel("Trocar PDF", { exact: true })
    .setInputFiles("public/fixtures/single-page.pdf");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByTestId("page-indicator")).toHaveText("1 / 1");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "1");
  await page
    .getByLabel("Trocar PDF", { exact: true })
    .setInputFiles("public/fixtures/pedalpdf-demo.pdf");
  await expect(page.getByTestId("page-indicator")).toHaveText("1 / 3");
  await expect(page.locator("canvas")).toHaveAttribute("data-page", "1");
  const samples: number[] = [];
  for (let i = 0; i < 12; i++) {
    await page.locator('[aria-label="Área do documento"]').focus();
    await page.keyboard.press(i % 2 === 0 ? "End" : "Home");
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-page",
      i % 2 === 0 ? "3" : "1",
    );
    samples.push(
      Number(await page.locator("canvas").getAttribute("data-render-ms")),
    );
  }
  const sorted = samples.sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      benchmark: "PDF getPage→canvas commit",
      samples: 12,
      p95Ms: sorted[Math.floor(sorted.length * 0.95)],
      viewport: page.viewportSize(),
      fixtureBytes: statSync("public/fixtures/pedalpdf-demo.pdf").size,
    }),
  );
});
