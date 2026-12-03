#!/usr/bin/env node
/**
 * Content validator — runs before every build, locally and in CI.
 * Fails fast (exit 1) with plain-language messages naming the offending field.
 * Warnings print but do not fail the build.
 */
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "data", "profile.json");

const errors = [];
const warnings = [];

let data;
try {
  data = JSON.parse(readFileSync(dataPath, "utf8"));
} catch (e) {
  console.error(`✖ data/profile.json does not parse as JSON: ${e.message}`);
  process.exit(1);
}

const isUrl = (v) => typeof v === "string" && /^https?:\/\/[^\s]+\.[^\s]+/.test(v);
const req = (cond, msg) => { if (!cond) errors.push(msg); };

/* ── Required shape ────────────────────────────────────────────────────── */
req(typeof data.site?.title === "string" && data.site.title.length > 0, "site.title is missing — this is the browser-tab / search-result title.");
req(typeof data.site?.description === "string" && data.site.description.length > 0, "site.description is missing — it powers search results and social previews.");
req(isUrl(data.site?.origin) && data.site.origin.startsWith("https://"), "site.origin must be the full https:// address the site is served from (social images break otherwise).");
req(typeof data.person?.name === "string" && data.person.name.length > 0, "person.name is missing.");
req(typeof data.person?.headline === "string" && data.person.headline.length > 0, "person.headline is missing.");
req(typeof data.person?.photo === "string" && data.person.photo.length > 0, "person.photo is missing — it should point at a file in public/, e.g. /images/profile.jpg.");
req(typeof data.person?.photoAlt === "string" && data.person.photoAlt.length > 0, "person.photoAlt is missing — every image needs alt text.");

/* Photo file must actually exist in public/ */
if (data.person?.photo && !existsSync(path.join(root, "public", data.person.photo))) {
  errors.push(`person.photo points at ${data.person.photo}, but public${data.person.photo} does not exist.`);
}

/* Documents: an enabled document's PDF must exist */
for (const [key, d] of Object.entries(data.documents || {})) {
  if (key.startsWith("_") || !d?.enabled) continue;
  req(typeof d.path === "string" && d.path.endsWith(".pdf"), `documents.${key}.path must point at a .pdf in public/.`);
  if (d.path && !existsSync(path.join(root, "public", d.path))) {
    errors.push(`documents.${key} is enabled but public${d.path} is missing. Add the PDF (npm run pdf) or set enabled to false.`);
  }
}

/* Every link anywhere in the file must be a full URL */
function walk(node, at) {
  if (Array.isArray(node)) return node.forEach((v, i) => walk(v, `${at}[${i}]`));
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k.startsWith("_")) continue;
      if (/^(href|orgUrl|verifyUrl|endpoint)$/.test(k) && v) {
        const ok = k === "href" && typeof v === "string" && v.startsWith("#") ? true : isUrl(v);
        req(ok, `${at}.${k} "${v}" doesn't look like a full URL (or a #section anchor).`);
        if (isUrl(v)) req(v.startsWith("https://"), `${at}.${k} "${v}" should use https://.`);
      }
      walk(v, `${at}.${k}`);
    }
  }
}
walk(data, "profile");

/* Contact form: Formspree ID shape */
if (data.contact?.form?.formspreeId) {
  req(/^[a-z0-9]+$/i.test(data.contact.form.formspreeId), "contact.form.formspreeId doesn't look like a Formspree ID (letters/digits only, e.g. mgogwpzj).");
}

/* Nav anchors must point at a section that exists */
const sectionIds = { about: "about", now: "now", cssa: "cssa", techfest: "techfest", leadership: "leadership",
  credentials: "credentials", recognition: "recognition", skills: "skills", conferences: "conferences",
  work: "work", contactSection: "contact" };
(data.nav?.items || []).forEach((n, i) => {
  req(n.label, `nav.items[${i}] has no label.`);
  if ((n.href || "").startsWith("#")) {
    const key = Object.keys(sectionIds).find((k) => `#${sectionIds[k]}` === n.href);
    req(key && data[key]?.visible !== false, `nav.items[${i}] ("${n.label}") points at ${n.href}, which isn't a visible section.`);
  }
});

/* ── Privacy checks (this file is published verbatim) ─────────────────── */
const text = JSON.stringify(data);
if (/\+?61\s?4\d{2}[\s-]?\d{3}[\s-]?\d{3}|\b04\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/.test(text)) {
  errors.push("Something in profile.json looks like an Australian mobile number. This file is public — remove it (or restructure it so it no longer matches a phone pattern if it truly isn't one).");
}
if (/\b\d{2,4}[\s-]\d{3}[\s-]\d{3,4}\b/.test(text)) {
  warnings.push("A number sequence in the file resembles a phone number — double-check nothing private is being published.");
}
const personalEmail = /[A-Za-z0-9._%+-]+@(gmail|hotmail|outlook|yahoo|protonmail|proton|icloud)\.[a-z.]+/i;
if (personalEmail.test(text) && !data.contact?.allowPublicEmail) {
  warnings.push("A personal-provider email address appears in the file. If publishing it is deliberate, set contact.allowPublicEmail: true to acknowledge.");
}

/* ── Quality nudges ───────────────────────────────────────────────────── */
const dLen = (data.site?.description || "").length;
if (dLen && (dLen < 90 || dLen > 140)) {
  warnings.push(`site.description is ${dLen} characters — aim for 110–120 so link previews don't truncate.`);
}

/* ── PDFs: no phone numbers, no tool metadata, no active content ──────── */
const { checkPdf } = await import("./check-pdfs.mjs");
const { readdirSync } = await import("node:fs");
for (const f of readdirSync(path.join(root, "public")).filter((n) => n.toLowerCase().endsWith(".pdf"))) {
  for (const p of await checkPdf(path.join(root, "public", f))) errors.push(`public/${f}: ${p}. Re-run: npm run pdf -- "<source.pdf>" public/${f} "<Title>"`);
}

/* ── Report ───────────────────────────────────────────────────────────── */
for (const w of warnings) console.warn(`⚠ ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`✖ ${e}`);
  console.error(`\nContent validation failed: ${errors.length} error(s) in data/profile.json.`);
  process.exit(1);
}
console.log(`✓ Content validation passed (${warnings.length} warning(s)).`);
