import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against the real static export in out/, served the
 * way GitHub Pages serves it. Run `npm run build` first.
 *
 * Set BASE_URL to test another deployment, e.g. the live site after deploy:
 *   BASE_URL=https://peterwoodhead.com npx playwright test
 */
const PORT = 4173;
const baseURL = process.env.BASE_URL || `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "small-phone", use: { ...devices["iPhone SE"], defaultBrowserType: "chromium" } },
    { name: "tablet", use: { ...devices["Desktop Chrome"], viewport: { width: 820, height: 1180 } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : { command: `npx serve out -l ${PORT} --no-clipboard`, port: PORT, reuseExistingServer: !process.env.CI },
});
