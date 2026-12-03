# peterwoodhead.com

Personal site for Peter Woodhead. Fully static: Next.js 14 (App Router,
`output: 'export'`) and Tailwind CSS 3.4, tested and deployed to GitHub Pages
by GitHub Actions, served at **https://peterwoodhead.com** behind Cloudflare.

Design: navy-slate and green, Space Grotesk / DM Sans / JetBrains Mono,
left-border section headings and a static hexagon lattice behind the hero.
Light and dark schemes are both defined in `app/globals.css` and applied
before first paint.

## Content

**All content lives in [`data/profile.json`](data/profile.json).** Components
only render what's in it. See [EDITING.md](EDITING.md) for routine updates,
including replacing the resume.

### Shareable document links

| URL | File | Notes |
|---|---|---|
| `https://peterwoodhead.com/resume.pdf` | `public/resume.pdf` | Public resume (no phone number) |
| `https://peterwoodhead.com/isc2-cc-certificate.pdf` | `public/isc2-cc-certificate.pdf` | ISC2 CC certificate |

The URLs are fixed so links pasted into job applications keep working. Add or
replace PDFs with `npm run pdf -- "<source.pdf>" public/<name>.pdf "<Title>"`,
which strips metadata before the file is committed (the repository is public).

## Build pipeline

`npm run build` runs:

1. **`scripts/validate-content.mjs`** (prebuild): checks the data file and
   every PDF in `public/` via **`scripts/check-pdfs.mjs`**. Fails on phone
   numbers, tool metadata, active PDF content, non-https links, or menu items
   pointing at hidden sections.
2. **`scripts/generate-assets.mjs`** (prebuild): Open Graph image, icons,
   manifest, `robots.txt`, `sitemap.xml`, `.well-known/security.txt`, QR code.
   All generated files are gitignored.
3. `next build` → `out/`
4. **`scripts/postbuild-csp.mjs`** (postbuild): hashes each page's inline
   scripts and inserts a Content-Security-Policy `<meta>` tag allowing only
   those, same-origin files, and Formspree.

## Tests and CI

`.github/workflows/deploy.yml` runs on every push and pull request:

- `npm test`: unit tests for the PDF privacy checker
- build (including all checks above)
- `npx playwright test`: phone, small phone, tablet and desktop. Sections
  render, key facts present, no horizontal scroll, no console/CSP errors,
  images load, PDFs served as PDFs, `robots.txt` / sitemap / `security.txt`,
  no `/edit/` or `/data/profile.json`, axe WCAG 2.1 AA in both themes
- Lighthouse budgets (`lighthouserc*.json`): mobile ≥ 90 performance, ≥ 95
  everything else; desktop ≥ 95 across the board
- `npm audit` (informational, see below)

Only `main` deploys, and only after all of that passes. A final `verify` job
re-runs the browser tests against the live site and checks the Cloudflare
security headers documented in [DNS.md](DNS.md).

Dependabot opens monthly update PRs (`.github/dependabot.yml`).

**Known audit findings:** `npm audit` reports advisories against Next.js 14.
They concern Next's server features (image optimiser, server actions,
middleware, rewrites), none of which exist in a static export served by
GitHub Pages. Upgrading to a current Next.js major is still worth doing as
its own change.

## Security and privacy

- No phone number anywhere: enforced for the data file and inside PDFs
- PDF metadata stripped; build fails if it comes back
- CSP with hashed inline scripts (no `'unsafe-inline'` for scripts),
  `object-src 'none'`, forms only to Formspree
- `robots.txt` refuses AI-training crawlers; PDFs are excluded from the sitemap
  and get `X-Robots-Tag: noindex` at Cloudflare
- `/.well-known/security.txt` for reporting issues
- Cloudflare: HSTS, frame blocking, nosniff, referrer and permissions
  policies, Bot Fight Mode and AI-bot blocking (dashboard steps in DNS.md)
- No cookies, no analytics. The only stored value is the theme choice in the
  visitor's own browser

## Local development

```bash
npm ci
npm run dev           # http://localhost:3000
npm run build         # full pipeline → out/
npm run preview       # serve out/ at http://localhost:4173
npm test
npx playwright test   # needs a build; first run: npx playwright install chromium
```

Node 22+ (see `.nvmrc`).

## Hosting portability

The site builds at a root domain or a sub-path by configuration only:

- `asset(path)` in `lib/data.js` prefixes every bundled-asset reference with
  `NEXT_PUBLIC_BASE_PATH`.
- `absUrl(path)` builds absolute URLs from `NEXT_PUBLIC_SITE_ORIGIN` for
  everything that leaves the page (canonical, Open Graph, JSON-LD, sitemap).

| Deployment | `NEXT_PUBLIC_BASE_PATH` | `NEXT_PUBLIC_SITE_ORIGIN` |
|---|---|---|
| peterwoodhead.com (current) | `""` | `https://peterwoodhead.com` |
| gr33nmari0.github.io/personal_website | `/personal_website` | `https://gr33nmari0.github.io` |

Both are set at the top of the workflow. Custom domain and Cloudflare setup:
[DNS.md](DNS.md).

### Social preview caching

LinkedIn, Facebook, Discord etc. cache link previews hard. After changing the
share image or description, re-scrape with the
[LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) or share a
cache-busted URL (`https://peterwoodhead.com/?v=2`).

## Repository structure

```
data/profile.json          all content
lib/data.js                data access + asset()/absUrl()
lib/icons.js               inline SVG icons
app/layout.jsx             metadata, Open Graph, JSON-LD, theme-before-paint
app/page.jsx               section order
components/                Hero, Navbar, Sections, Contact, ContactForm, ...
scripts/                   validate, PDF check/prepare, generate assets, CSP
tests/unit/                PDF checker tests (node:test)
tests/e2e/                 Playwright + axe
public/                    CNAME, favicon, photo, PDFs (+ generated files)
.github/workflows/         test → deploy → verify
EDITING.md                 content how-to
DNS.md                     domain, Cloudflare, security headers
```
