import { defineConfig, devices } from "@playwright/test";

import { assertTestDatabaseUrl } from "./scripts/database-target";

const databaseUrl = assertTestDatabaseUrl(process.env.DATABASE_URL ?? "");
const baseURL = "http://127.0.0.1:3102";

// Access rules, headers and indexing are decided by the server, so one screen size is enough. A spec that checks
// anything visible belongs at all three sizes, and must not be listed here.
const sizeIndependentSpecs = ["admin", "admin-password", "attempts", "deployment-check", "indexing", "security-headers", "student-access"]
  .map((spec) => `**/${spec}.spec.ts`);

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  // Screenshots differ by font rendering, so baselines are kept per operating system.
  snapshotPathTemplate: "{testDir}/__screenshots__/{platform}/{arg}{ext}",
  projects: [
    // The frame-time budgets run in their own project, so no other test competes for the CPU while frames are
    // measured (motion.spec.ts "performance budgets"): in CI on a machine of their own, elsewhere after the desktop tests.
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] }, grepInvert: /performance budgets/ },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] }, testIgnore: sizeIndependentSpecs, grepInvert: /performance budgets/ },
    { name: "tablet-chromium", use: { viewport: { width: 820, height: 1180 } }, testIgnore: sizeIndependentSpecs, grepInvert: /performance budgets/ },
    {
      name: "performance", use: { ...devices["Desktop Chrome"] },
      testMatch: "motion.spec.ts", grep: /performance budgets/, dependencies: ["desktop-chromium"],
      // Frame timing on shared CI machines is noisy; a real regression fails every attempt.
      retries: process.env.CI ? 2 : 0,
    },
  ],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3102",
    url: baseURL,
    reuseExistingServer: false,
    env: { DATABASE_URL: databaseUrl, NODE_ENV: "production", SITE_URL: baseURL, NEXT_TELEMETRY_DISABLED: "1" },
    timeout: 60000,
  },
});
