import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentLoadingTask,
  type PDFDocumentProxy,
  type RenderTask,
} from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
GlobalWorkerOptions.workerSrc = workerUrl;

export type PasswordRequest = {
  reason: number;
  submit: (password: string) => void;
  cancel: () => void;
};
export class PdfJsEngine {
  private loading?: PDFDocumentLoadingTask;
  private document?: PDFDocumentProxy;
  private renderTask?: RenderTask;
  private generation = 0;
  private renderGeneration = 0;

  async open(
    file: File,
    password: (request: PasswordRequest | null) => void,
  ): Promise<number> {
    this.dispose();
    const generation = this.generation;
    if (file.size > 100 * 1024 * 1024)
      throw new Error("O limite é 100 MiB por PDF.");
    const data = new Uint8Array(await file.arrayBuffer());
    if (generation !== this.generation) return 0;
    if (!new TextDecoder().decode(data.subarray(0, 1024)).includes("%PDF-"))
      throw new Error("O arquivo não contém uma assinatura PDF válida.");
    const task = getDocument({
      data,
      cMapUrl: `${import.meta.env.BASE_URL}pdf-assets/cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${import.meta.env.BASE_URL}pdf-assets/standard_fonts/`,
      wasmUrl: `${import.meta.env.BASE_URL}pdf-assets/wasm/`,
    });
    this.loading = task;
    let cancelled = false;
    task.onPassword = (submit: (value: string) => void, reason: number) =>
      password({
        reason,
        submit: (value) => {
          password(null);
          submit(value);
        },
        cancel: () => {
          cancelled = true;
          password(null);
          this.dispose();
        },
      });
    try {
      const document = await task.promise;
      if (generation !== this.generation) {
        await task.destroy();
        return 0;
      }
      this.document = document;
      return document.numPages;
    } catch (error) {
      if (cancelled)
        throw new DOMException(
          "A abertura do PDF foi cancelada.",
          "AbortError",
        );
      throw error;
    } finally {
      if (generation === this.generation) password(null);
    }
  }

  async render(
    canvas: HTMLCanvasElement,
    pageNumber: number,
    zoom: number,
    rotation: number,
    fit: "width" | "height" | "manual",
    width: number,
    height: number,
  ): Promise<void> {
    const started = performance.now();
    const token = ++this.renderGeneration;
    const generation = this.generation;
    this.renderTask?.cancel();
    const document = this.document;
    if (!document) return;
    const page = await document.getPage(pageNumber);
    if (token !== this.renderGeneration || generation !== this.generation)
      return;
    const base = page.getViewport({ scale: 1, rotation });
    const scale =
      fit === "width"
        ? Math.max(0.1, (width - 40) / base.width)
        : fit === "height"
          ? Math.max(0.1, (height - 40) / base.height)
          : zoom;
    const viewport = page.getViewport({ scale });
    // Render isolado: um resultado obsoleto nunca desenha no canvas visível.
    const scratch = window.document.createElement("canvas");
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(16_000_000 / (viewport.width * viewport.height)),
    );
    scratch.width = Math.ceil(viewport.width * dpr);
    scratch.height = Math.ceil(viewport.height * dpr);
    const task = page.render({
      canvas: scratch,
      viewport,
      transform: [dpr, 0, 0, dpr, 0, 0],
    });
    this.renderTask = task;
    try {
      await task.promise;
      if (token !== this.renderGeneration || generation !== this.generation)
        return;
      canvas.width = scratch.width;
      canvas.height = scratch.height;
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      canvas.getContext("2d")?.drawImage(scratch, 0, 0);
      canvas.dataset.page = String(pageNumber);
      canvas.dataset.renderMs = String(performance.now() - started);
    } catch (error) {
      if (
        !(error instanceof Error) ||
        error.name !== "RenderingCancelledException"
      )
        throw error;
    } finally {
      page.cleanup();
      scratch.width = 0;
      scratch.height = 0;
      if (this.renderTask === task) this.renderTask = undefined;
    }
  }
  cancelRender() {
    this.renderGeneration++;
    this.renderTask?.cancel();
  }
  dispose() {
    this.generation++;
    this.cancelRender();
    if (this.loading) void this.loading.destroy().catch(() => undefined);
    this.loading = undefined;
    this.document = undefined;
  }
}
