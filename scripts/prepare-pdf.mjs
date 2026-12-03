#!/usr/bin/env node
/**
 * Copy a PDF into public/ with its metadata scrubbed.
 *
 *   npm run pdf -- "<source.pdf>" public/resume.pdf "Peter Woodhead - Resume"
 *
 * Word/macOS/iText exports carry an Info dictionary (Producer = OS build,
 * Creator = app, timestamps) and sometimes an XMP packet. The repository is
 * public, so the file is cleaned BEFORE it is committed, not at build time.
 * Only a Title and Author are written back. Page content is untouched.
 *
 * scripts/check-pdfs.mjs re-checks every published PDF on each build.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";

const [src, dest, title] = process.argv.slice(2);
if (!src || !dest) {
  console.error('Usage: npm run pdf -- "<source.pdf>" public/<name>.pdf "<Title>"');
  process.exit(1);
}

const doc = await PDFDocument.load(readFileSync(src), { updateMetadata: false });

// Drop the XMP packet and replace the Info dictionary wholesale.
doc.catalog.delete(PDFName.of("Metadata"));
const info = doc.context.obj({});
info.set(PDFName.of("Title"), PDFString.of(title || "Peter Woodhead"));
info.set(PDFName.of("Author"), PDFString.of("Peter Woodhead"));
doc.context.trailerInfo.Info = doc.context.register(info);

const out = await doc.save({ updateFieldAppearances: false });
writeFileSync(dest, out);
console.log(`✓ ${dest} (${(out.length / 1024).toFixed(0)} kB, metadata scrubbed)`);
