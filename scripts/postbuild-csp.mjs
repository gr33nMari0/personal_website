#!/usr/bin/env node
/**
 * Adds a Content-Security-Policy <meta> tag to every exported HTML page.
 *
 * GitHub Pages can't set response headers, so the policy travels inside the
 * page. Next.js inlines small bootstrap scripts, so instead of allowing all
 * inline script ('unsafe-inline') this hashes each inline script on each
 * page and allows exactly those. Anything injected later won't match a hash
 * and won't run.
 *
 * Header-only directives (frame-ancestors, report-to) can't be set from a
 * meta tag; Cloudflare adds them as response headers (see DNS.md).
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "out");

export const BASE_POLICY = {
  "default-src": ["'self'"],
  "script-src": ["'self'"],
  "style-src": ["'self'", "'unsafe-inline'"], // React style={{}} attributes
  "img-src": ["'self'", "data:"],
  "font-src": ["'self'"],
  "connect-src": ["'self'", "https://formspree.io"],
  "form-action": ["'self'", "https://formspree.io"],
  "base-uri": ["'self'"],
  "object-src": ["'none'"],
  "manifest-src": ["'self'"],
  "upgrade-insecure-requests": [],
};

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith(".html") ? [p] : [];
  });
}

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi;

for (const file of htmlFiles(outDir)) {
  let html = readFileSync(file, "utf8");
  if (html.includes('http-equiv="Content-Security-Policy"')) continue;

  const hashes = new Set();
  for (const [, attrs, body] of html.matchAll(INLINE_SCRIPT)) {
    if (/type=["']application\/(ld\+)?json["']/i.test(attrs)) continue; // data, never executed
    if (!body) continue;
    hashes.add(`'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`);
  }

  const policy = { ...BASE_POLICY, "script-src": [...BASE_POLICY["script-src"], ...hashes] };
  const value = Object.entries(policy).map(([k, v]) => [k, ...v].join(" ")).join("; ");
  const meta = `<meta http-equiv="Content-Security-Policy" content="${value}"/>`;

  // Must precede every script it governs: insert directly after <head>.
  html = html.replace(/<head([^>]*)>/i, (m) => `${m}${meta}`);
  writeFileSync(file, html);
  console.log(`✓ CSP added to ${path.relative(root, file)} (${hashes.size} inline script hash(es))`);
}
