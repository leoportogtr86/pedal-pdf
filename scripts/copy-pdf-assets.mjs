import { cpSync, mkdirSync } from "node:fs";
mkdirSync("public/pdf-assets", { recursive: true });
for (const dir of ["cmaps", "standard_fonts", "wasm"])
  cpSync(`node_modules/pdfjs-dist/${dir}`, `public/pdf-assets/${dir}`, {
    recursive: true,
  });
