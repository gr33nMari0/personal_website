#!/usr/bin/env node
/**
 * Privacy and safety gate for every PDF published from public/.
 * Runs as part of `npm run validate-content`, so a bad file fails the build
 * locally and in CI before it can deploy.
 *
 * Fails when a PDF:
 *  - contains text that looks like an Australian phone number
 *  - carries tool/OS fingerprints in its metadata (Producer, Creator, XMP)
 *  - contains active content (JavaScript, auto-run actions, launch actions,
 *    embedded files)
 *
 * Fix a failure with: npm run pdf -- "<source.pdf>" public/<name>.pdf "<Title>"
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, PDFDict, PDFName } from "pdf-lib";
import { extractText, getDocumentProxy } from "unpdf";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");

const PHONE = /(\+?61[\s-]?4\d{2}[\s-]?\d{3}[\s-]?\d{3})|\b04\d{2}[\s-]?\d{3}[\s-]?\d{3}\b|\(0\d\)\s?\d{4}\s?\d{4}/;
const ALLOWED_INFO = new Set(["Title", "Author"]);
const ACTIVE_KEYS = ["JS", "JavaScript", "OpenAction", "AA", "Launch", "EmbeddedFiles", "EmbeddedFile", "RichMedia"];

export async function checkPdf(file) {
  const problems = [];
  const bytes = readFileSync(file);

  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const infoRef = doc.context.trailerInfo.Info;
  const info = infoRef ? doc.context.lookup(infoRef) : undefined;
  if (info instanceof PDFDict) {
    for (const key of info.keys()) {
      const name = key.decodeText();
      if (!ALLOWED_INFO.has(name)) problems.push(`metadata field "${name}" is present (only Title and Author are allowed)`);
    }
  }
  if (doc.catalog.has(PDFName.of("Metadata"))) problems.push("an XMP metadata packet is present");

  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFDict ? obj : obj?.dict;
    if (!(dict instanceof PDFDict)) continue;
    for (const k of ACTIVE_KEYS) {
      if (dict.has(PDFName.of(k))) problems.push(`active content key /${k} found`);
    }
  }

  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  if (PHONE.test(text)) problems.push("the text contains something that looks like a phone number");

  return [...new Set(problems)];
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const pdfs = readdirSync(pub).filter((f) => f.toLowerCase().endsWith(".pdf"));
  let failed = 0;
  for (const f of pdfs) {
    const problems = await checkPdf(path.join(pub, f));
    if (problems.length) {
      failed++;
      for (const p of problems) console.error(`✖ public/${f}: ${p}`);
    }
  }
  if (failed) {
    console.error(`\nPDF check failed for ${failed} file(s). Re-export or run: npm run pdf -- "<source.pdf>" public/<name>.pdf "<Title>"`);
    process.exit(1);
  }
  console.log(`✓ PDF check passed (${pdfs.length} file(s): no phone numbers, no tool metadata, no active content).`);
}
