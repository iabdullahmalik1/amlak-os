import { jsPDF } from "jspdf";

/*
 * Real PDF documents built from the platform record: statements, contract notes, confirmations and reports.
 * One renderer: a branded header, details, figures, tables and notes, paginated on A4.
 */

export type PdfTable = { head: string[]; rows: (string | number)[][]; align?: ("l" | "r")[]; widths?: number[]; total?: (string | number)[] };
export type PdfSection = { heading?: string; text?: string; kpis?: [string, string][]; table?: PdfTable; pairs?: [string, string][] };
export type PdfDoc = { file: string; title: string; subtitle?: string; label?: string; to?: string[]; meta?: [string, string][]; sections: PdfSection[]; footer?: string };

const GREEN: [number, number, number] = [12, 101, 58];
const GOLD: [number, number, number] = [223, 196, 43];
const INK: [number, number, number] = [18, 28, 24];
const MUTED: [number, number, number] = [104, 116, 110];
const LINE: [number, number, number] = [222, 228, 224];

let tile: string | null = null;
async function logo() {
  if (tile) return tile;
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}brand/amlak-tile.png`);
    const b = await r.blob();
    tile = await new Promise<string>((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.readAsDataURL(b); });
  } catch { tile = null; }
  return tile;
}

export async function makePdf(d: PdfDoc, mode: "save" | "open" = "save") {
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 44;
  const img = await logo();
  let y = 0;
  let page = 1;

  const header = (first: boolean) => {
    doc.setFillColor(...GREEN);
    doc.rect(0, 0, W, first ? 118 : 46, "F");
    doc.setFillColor(...GOLD);
    doc.rect(0, first ? 118 : 46, W, 3, "F");
    if (img) doc.addImage(img, "PNG", M, first ? 30 : 10, first ? 40 : 26, first ? 42 : 27);
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(first ? 20 : 11);
    doc.text(first ? d.title : `Amlak  ·  ${d.title}`, first ? M + 54 : M + 36, first ? 52 : 28);
    if (first && d.subtitle) { doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor(214, 232, 222); doc.text(d.subtitle, M + 54, 70); }
    if (first && d.label) { doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...GOLD); doc.text(d.label.toUpperCase(), W - M, 40, { align: "right" }); }
    if (first) { doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(214, 232, 222); doc.text("Amlak Finance PJSC  ·  Dubai, United Arab Emirates", W - M, 96, { align: "right" }); }
    y = first ? 146 : 74;
  };
  const footer = () => {
    doc.setDrawColor(...LINE); doc.line(M, H - 40, W - M, H - 40);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...MUTED);
    doc.text(d.footer ?? "Amlak Finance PJSC is regulated by the Central Bank of the UAE. Powered by DAO Proptech.", M, H - 26);
    doc.text(`Page ${page}`, W - M, H - 26, { align: "right" });
  };
  const need = (h: number) => { if (y + h > H - 56) { footer(); doc.addPage(); page += 1; header(false); } };

  header(true);
  if (d.to?.length) {
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...INK);
    d.to.forEach((l, i) => { doc.setFont("helvetica", i === 0 ? "bold" : "normal"); doc.text(l, M, y + i * 14); });
  }
  if (d.meta?.length) {
    doc.setFontSize(9);
    d.meta.forEach(([k, v], i) => {
      doc.setFont("helvetica", "normal"); doc.setTextColor(...MUTED); doc.text(k, W - M - 170, y + i * 14);
      doc.setFont("helvetica", "bold"); doc.setTextColor(...INK); doc.text(v, W - M, y + i * 14, { align: "right" });
    });
  }
  y += Math.max(d.to?.length ?? 0, d.meta?.length ?? 0) * 14 + 18;

  for (const s of d.sections) {
    if (s.heading) {
      need(34);
      doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.setTextColor(...GREEN); doc.text(s.heading, M, y);
      y += 16;
    }
    if (s.text) {
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...INK);
      const lines = doc.splitTextToSize(s.text, W - M * 2) as string[];
      need(lines.length * 13);
      doc.text(lines, M, y); y += lines.length * 13 + 8;
    }
    if (s.kpis?.length) {
      const n = Math.min(4, s.kpis.length);
      const bw = (W - M * 2 - (n - 1) * 10) / n;
      const rows = Math.ceil(s.kpis.length / n);
      need(rows * 62);
      s.kpis.forEach(([k, v], i) => {
        const x = M + (i % n) * (bw + 10);
        const yy = y + Math.floor(i / n) * 62;
        doc.setFillColor(243, 247, 244); doc.roundedRect(x, yy, bw, 52, 6, 6, "F");
        doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...MUTED); doc.text(k, x + 10, yy + 18);
        doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(...INK); doc.text(v, x + 10, yy + 39);
      });
      y += rows * 62 + 6;
    }
    if (s.pairs?.length) {
      doc.setFontSize(9.5);
      for (const [k, v] of s.pairs) {
        const lines = doc.splitTextToSize(v, W - M * 2 - 170) as string[];
        need(lines.length * 13 + 8);
        doc.setFont("helvetica", "normal"); doc.setTextColor(...MUTED); doc.text(k, M, y);
        doc.setFont("helvetica", "bold"); doc.setTextColor(...INK); doc.text(lines, M + 170, y);
        y += lines.length * 13 + 6;
        doc.setDrawColor(...LINE); doc.line(M, y - 3, W - M, y - 3); y += 4;
      }
      y += 6;
    }
    if (s.table) {
      const t = s.table;
      const total = W - M * 2;
      const widths = t.widths ?? t.head.map(() => total / t.head.length);
      const sum = widths.reduce((a, b) => a + b, 0);
      const ws = widths.map((w) => (w / sum) * total);
      const drawHead = () => {
        doc.setFillColor(...GREEN); doc.rect(M, y - 11, total, 18, "F");
        doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(255, 255, 255);
        let x = M;
        t.head.forEach((h, i) => { const r = t.align?.[i] === "r"; doc.text(h, r ? x + ws[i] - 6 : x + 6, y + 1, { align: r ? "right" : "left" }); x += ws[i]; });
        y += 18;
      };
      need(40); drawHead();
      doc.setFontSize(8.5);
      t.rows.forEach((row, ri) => {
        const cells = row.map((c, i) => doc.splitTextToSize(String(c), ws[i] - 12) as string[]);
        const h = Math.max(...cells.map((c) => c.length)) * 11 + 7;
        if (y + h > H - 56) { footer(); doc.addPage(); page += 1; header(false); drawHead(); doc.setFontSize(8.5); }
        if (ri % 2 === 1) { doc.setFillColor(248, 250, 249); doc.rect(M, y - 10, total, h, "F"); }
        let x = M;
        cells.forEach((c, i) => {
          const r = t.align?.[i] === "r";
          doc.setFont("helvetica", "normal"); doc.setTextColor(...INK);
          doc.text(c, r ? x + ws[i] - 6 : x + 6, y, { align: r ? "right" : "left" });
          x += ws[i];
        });
        y += h;
      });
      if (t.total) {
        need(22);
        doc.setDrawColor(...GREEN); doc.setLineWidth(1); doc.line(M, y - 8, W - M, y - 8); doc.setLineWidth(0.5);
        let x = M;
        doc.setFont("helvetica", "bold");
        t.total.forEach((c, i) => { const r = t.align?.[i] === "r"; doc.text(String(c), r ? x + ws[i] - 6 : x + 6, y + 4, { align: r ? "right" : "left" }); x += ws[i]; });
        y += 20;
      }
      y += 14;
    }
  }
  footer();
  if (mode === "open") window.open(doc.output("bloburl"), "_blank");
  else doc.save(d.file);
}

export const aedText = (n: number, dp = 2) => `AED ${n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp })}`;
export const ccyText = (c: string, n: number, dp = 2) => `${c} ${n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp })}`;
export const dateText = (iso: string | Date) => new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
