import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { assertTestDatabaseUrl } from "./database-target.ts";
import { getLocalDatabaseSettings, repositoryRoot } from "./local-database.ts";
import { adminTestEnvironment } from "../tests/fixtures/admin-session.ts";

async function run(): Promise<void> {
  const mode = process.argv[2];
  if (mode !== "integration" && mode !== "browser" && mode !== "visual") {
    throw new Error("Choose integration, browser or visual tests.");
  }
  // Anything after the mode goes to the test runner, for example a single spec file or --update-snapshots.
  const runnerArguments = process.argv.slice(3);
  const inBrowser = mode !== "integration";
  const candidate = process.env.TEST_DATABASE_URL ?? (await getLocalDatabaseSettings("test")).connectionString;
  const databaseUrl = assertTestDatabaseUrl(candidate);
  const environment: NodeJS.ProcessEnv = {
    ...process.env, ...adminTestEnvironment, NODE_ENV: "test", DATABASE_URL: databaseUrl, DIRECT_URL: databaseUrl,
    ...(inBrowser ? { SITE_URL: "http://127.0.0.1:3102" } : {}),
    ...(mode === "visual" ? { VISUAL_REGRESSION: "1" } : {}),
  };

  execFileSync(process.execPath, [
    join(repositoryRoot, "node_modules/prisma/build/index.js"), "migrate", "deploy", "--config", "prisma7.config.ts",
  ], { cwd: repositoryRoot, env: environment, stdio: "inherit" });

  if (inBrowser) {
    // Exercise the same compiled assets users receive, without dev compilation races.
    execFileSync(process.execPath, [join(repositoryRoot, "node_modules/next/dist/bin/next"), "build"], {
      cwd: repositoryRoot, env: { ...environment, NODE_ENV: "production" }, stdio: "inherit",
    });
  }

  const command = mode === "integration"
    ? [join(repositoryRoot, "node_modules/vitest/vitest.mjs"), "run", "--config", "vitest.integration.config.ts"]
    : mode === "visual"
      ? [join(repositoryRoot, "node_modules/@playwright/test/cli.js"), "test", "tests/browser/visual.spec.ts", "--project", "desktop-chromium"]
      : [join(repositoryRoot, "node_modules/@playwright/test/cli.js"), "test"];

  execFileSync(process.execPath, [...command, ...runnerArguments], { cwd: repositoryRoot, env: environment, stdio: "inherit" });
}


run().catch(() => {
  console.error("Database tests failed. Use the isolated local test cluster; production DATABASE_URL is never a fallback.");
  process.exitCode = 1;
});
