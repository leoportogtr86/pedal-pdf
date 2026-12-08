import { writeFileSync } from "node:fs";
// PDF original, sem dependências nem conteúdo de terceiros. xref calculado em bytes ASCII.
const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R 5 0 R 7 0 R] /Count 3 >>",
];
for (let i = 1; i <= 3; i++) {
  objects.push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 9 0 R >> >> /Contents ${i * 2 + 2} 0 R >>`,
  );
  const stream = `BT /F1 30 Tf 60 740 Td (PedalPDF - Pagina ${i}) Tj /F1 16 Tf 0 -60 Td (Ensaio local / ${i} de 3) Tj 0 -80 Td (C       G       Am       F) Tj 0 -50 Td (Um passo, uma pagina. Toque no seu ritmo.) Tj ET`;
  objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
}
objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
let pdf = "%PDF-1.4\n";
const offsets = [0];
objects.forEach((obj, i) => {
  offsets.push(Buffer.byteLength(pdf));
  pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
});
const xref = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets
  .slice(1)
  .map((n) => `${String(n).padStart(10, "0")} 00000 n \n`)
  .join(
    "",
  )}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
writeFileSync("public/fixtures/pedalpdf-demo.pdf", pdf);
