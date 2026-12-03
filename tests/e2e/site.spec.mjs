import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";

const profile = JSON.parse(readFileSync(new URL("../../data/profile.json", import.meta.url), "utf8"));
const LIVE = !!process.env.BASE_URL;

/** Collect console errors and CSP violations for the whole test. */
function watchErrors(page) {
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test.describe("home page", () => {
  test("renders every visible section with no console or CSP errors", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(profile.person.lastName);

    for (const id of ["about", "now", "cssa", "techfest", "leadership", "credentials", "recognition", "skills", "conferences", "work", "contact"]) {
      await expect(page.locator(`section#${id}`), `section #${id}`).toHaveCount(1);
    }
    await page.waitForLoadState("networkidle");

    // Behind Cloudflare, Bot Fight Mode injects its own inline bot-detection
    // script (contains "__CF$cv$params"). It changes per request so it can't
    // be hashed, and the CSP correctly blocks it. Identify that one script by
    // its exact hash; any other violation or error still fails the test.
    const cfHashes = await page.$$eval("script:not([src])", async (scripts) => {
      const out = [];
      for (const s of scripts.filter((x) => x.textContent.includes("__CF$cv$params"))) {
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s.textContent));
        out.push(btoa(String.fromCharCode(...new Uint8Array(digest))));
      }
      return out;
    });
    const unexpected = errors.filter(
      (e) => !cfHashes.some((h) => e.includes("Content Security Policy") && e.includes(`'sha256-${h}'`))
    );
    expect(unexpected, unexpected.join("\n")).toEqual([]);
  });

  test("shows the key facts", async ({ page }) => {
    await page.goto("/");
    const body = page.locator("main");
    await expect(body).toContainText("1,700+");
    await expect(body).toContainText("49+");
    await expect(body).toContainText("16");
    await expect(body).toContainText("President of the ANU CSSA");
    await expect(body).toContainText("Certified in Cybersecurity");
    await expect(body).toContainText("ANUSA Best Discipline Club");
    await expect(body).toContainText("Attribution of Advanced Persistent Threats");
    await expect(body).toContainText("CJCA");
    await expect(body).toContainText("OPNsense");
    await expect(body).toContainText(profile.person.lead);
  });

  test("every image loads", async ({ page }) => {
    await page.goto("/");
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await page.waitForLoadState("networkidle");
    const broken = await page.$$eval("img", (imgs) =>
      imgs.filter((i) => i.loading !== "lazy" || i.getBoundingClientRect().top < innerHeight * 2)
        .filter((i) => !(i.complete && i.naturalWidth > 0) && getComputedStyle(i).display !== "none")
        .map((i) => i.src)
    );
    expect(broken).toEqual([]);
  });

  test("has no horizontal scroll", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("nav links reach their sections", async ({ page, isMobile }) => {
    await page.goto("/");
    for (const item of profile.nav.items) {
      await expect(page.locator(item.href)).toHaveCount(1);
    }
    if (isMobile) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(page.locator("#mobile-menu")).toBeVisible();
    }
  });

  test("passes axe accessibility checks (WCAG 2.1 AA) in both themes", async ({ page }) => {
    for (const theme of ["light", "dark"]) {
      // Load fresh in each scheme (the theme script follows the OS setting),
      // so no colour transitions are mid-flight when axe measures contrast.
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/");
      await expect(page.locator("html")).toHaveClass(theme === "dark" ? /dark/ : /^(?!.*dark)/);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      const summary = results.violations.map((v) => `${theme}: ${v.id} (${v.nodes.length}) ${v.help}`);
      expect(results.violations, summary.join("\n")).toEqual([]);
    }
  });

  test("external links open safely", async ({ page }) => {
    await page.goto("/");
    const unsafe = await page.$$eval('a[target="_blank"]', (as) =>
      as.filter((a) => !/noopener/.test(a.rel) || !/noreferrer/.test(a.rel)).map((a) => a.href)
    );
    expect(unsafe).toEqual([]);
  });

  test("ships a Content-Security-Policy", async ({ page }) => {
    await page.goto("/");
    const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
  });
});

test.describe("documents", () => {
  for (const [key, doc] of Object.entries(profile.documents).filter(([k, d]) => !k.startsWith("_") && d.enabled)) {
    test(`${key} PDF is served at its stable URL and linked from the page`, async ({ page, request }) => {
      const res = await request.get(doc.path);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain("application/pdf");
      const bytes = await res.body();
      expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");

      await page.goto("/");
      await expect(page.locator(`a[href$="${doc.path}"]`).first()).toBeAttached();
    });
  }
});

test.describe("site files", () => {
  test("robots, sitemap, security.txt and 404", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("User-agent: GPTBot");
    expect(robots).toContain("Sitemap:");

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).not.toContain(".pdf");

    const sec = await request.get("/.well-known/security.txt");
    expect(sec.status()).toBe(200);
    const secText = await sec.text();
    expect(secText).toMatch(/^Contact: mailto:/m);
    expect(new Date(secText.match(/^Expires: (.+)$/m)[1]).getTime()).toBeGreaterThan(Date.now());

    // Not published. Locally that's a 404; behind Cloudflare, bot protection
    // may answer requests from CI runners with 403 first. Either way the file
    // isn't served, and a 200 still fails.
    for (const p of ["/data/profile.json", "/edit/"]) {
      expect([403, 404], p).toContain((await request.get(p)).status());
    }
  });
});

test.describe("live response headers", () => {
  test.skip(!LIVE, "only meaningful against the deployed site behind Cloudflare");
  test("security headers are set at the edge", async ({ request }) => {
    const h = (await request.get("/")).headers();
    expect(h["strict-transport-security"]).toBeTruthy();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBeTruthy();
    expect(h["x-frame-options"] || h["content-security-policy"]).toBeTruthy();

    const pdf = (await request.get(profile.documents.resume.path)).headers();
    expect(pdf["x-robots-tag"]).toContain("noindex");
  });
});
