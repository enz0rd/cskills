import { defineConfig, devices } from "@playwright/test";

// E2E against the production server (next build && next start), spec F1-F6.
// The build reads the catalog from raw.githubusercontent.com once; visits never call GitHub.
const PORT = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./e2e/.results",
  reporter: [["list"], ["html", { outputFolder: "./e2e/.report", open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Spec: works from 320 px wide, no horizontal scroll.
    { name: "mobile-320", use: { ...devices["Desktop Chrome"], viewport: { width: 320, height: 640 }, hasTouch: true }, testIgnore: /(api|pendentes)\.spec\.ts/ },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/api/catalog`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
