# Editing the site

All visible content lives in **one file**: `data/profile.json`. Edit it in
WebStorm or on GitHub (open the file → pencil icon), commit to `main`, and the
site rebuilds and redeploys in a few minutes. Every block in the file has a
`_comment` explaining what it controls.

## Common tasks

- **Update the resume**: export the PDF from Word **without the phone
  number**, then run

  ```bash
  npm run pdf -- "/path/to/Your Resume.pdf" public/resume.pdf "Peter Woodhead - Resume"
  ```

  This copies it in with the metadata (OS version, app name, timestamps)
  removed. Commit `public/resume.pdf`. The link
  `https://peterwoodhead.com/resume.pdf` never changes, so links you've
  already put in job applications pick up the new version. Purge it in
  Cloudflare if you need the change visible immediately (see DNS.md).
- **Add a certificate or other PDF**: same command with a new file name, then
  add an entry under `documents` and link it where you want it.
- **Change the "Currently" strip**: `now.items`. Each has a label, title,
  detail, and an optional link or tags.
- **Add an award**: `recognition.items`, newest first.
- **Add a role**: `leadership.items` or `work.items`, newest first.
- **Hide a section**: set its `"visible"` to `false` and remove its entry from
  `nav.items` (the build fails if the menu points at a hidden section).
- **Highlight a phrase**: wrap it in `**double asterisks**`.
- **Change the photo**: replace `public/images/profile.jpg`, keeping the name.
  The social-share image regenerates from it.

## What the build checks

Before anything deploys, CI:

- rejects phone numbers in `profile.json` **and inside every PDF**, PDFs that
  still carry tool metadata, and PDFs containing scripts or embedded files
- checks every link is a full `https://` URL and every menu item points at a
  real section
- builds the site, then tests it in a browser at phone, tablet and desktop
  sizes: every section renders, nothing scrolls sideways, no console or
  security-policy errors, both PDFs download, accessibility (WCAG 2.1 AA) in
  light and dark themes
- runs Lighthouse with minimum scores for performance, accessibility, best
  practices and SEO

If a run fails, open the **Actions** tab on GitHub and click the red run. The
content checker names the field to fix.

## Running it locally

```bash
npm ci
npm run dev           # http://localhost:3000, live reload
npm run build         # validate → generate → export to out/ → add CSP
npm test              # unit tests for the PDF checker
npx playwright test   # browser tests against out/ (build first)
```

## Never put in the content file or a PDF

Both are public. No phone numbers, home address, date of birth, passwords,
tokens, or other people's personal details.
