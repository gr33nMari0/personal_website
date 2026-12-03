import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PDFDocument, StandardFonts, PDFName } from "pdf-lib";
import { checkPdf } from "../../scripts/check-pdfs.mjs";

const dir = mkdtempSync(path.join(tmpdir(), "pdfcheck-"));

async function makePdf(name, { text = "Peter Woodhead", producer, js } = {}) {
  const doc = await PDFDocument.create({ updateMetadata: false });
  const page = doc.addPage();
  page.drawText(text, { x: 50, y: 700, size: 12, font: await doc.embedFont(StandardFonts.Helvetica) });
  if (producer) doc.setProducer(producer);
  if (js) doc.catalog.set(PDFName.of("OpenAction"), doc.context.obj({ S: "JavaScript", JS: "app.alert(1)" }));
  const file = path.join(dir, name);
  writeFileSync(file, await doc.save());
  return file;
}

test("a clean PDF passes", async () => {
  assert.deepEqual(await checkPdf(await makePdf("clean.pdf")), []);
});

test("an Australian mobile number in the text fails", async () => {
  for (const n of ["0400 123 456", "0400123456", "+61 400 123 456"]) {
    const problems = await checkPdf(await makePdf(`phone-${n.replace(/\W/g, "")}.pdf`, { text: `Mobile ${n}` }));
    assert.ok(problems.some((p) => p.includes("phone")), `${n}: ${problems}`);
  }
});

test("'Mob # Available on Request' passes", async () => {
  assert.deepEqual(await checkPdf(await makePdf("onrequest.pdf", { text: "Mob # Available on Request" })), []);
});

test("tool metadata fails", async () => {
  const problems = await checkPdf(await makePdf("meta.pdf", { producer: "macOS Version 27.0.1" }));
  assert.ok(problems.some((p) => p.includes("Producer")), String(problems));
});

test("embedded JavaScript fails", async () => {
  const problems = await checkPdf(await makePdf("js.pdf", { js: true }));
  assert.ok(problems.some((p) => p.includes("/OpenAction") || p.includes("/JS")), String(problems));
});

test("the published PDFs pass", async () => {
  const pub = path.resolve(import.meta.dirname, "../../public");
  const pdfs = readdirSync(pub).filter((f) => f.endsWith(".pdf"));
  assert.ok(pdfs.length >= 1);
  for (const f of pdfs) assert.deepEqual(await checkPdf(path.join(pub, f)), [], f);
});
