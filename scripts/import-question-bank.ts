import { existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import nextEnvironment from "@next/env";
import { createServer } from "vite";

import type * as ImportModule from "../src/features/content-import/server/run-import.ts";
import { describeDatabaseTarget, resolveSessionDatabaseUrl } from "./database-target.ts";

/**
 * Imports a supplied question package as drafts, or publishes its approved questions. See
 * documentation/FEATURES/content-import.md.
 *
 *   node scripts/import-question-bank.ts --source <key> --path <folder> [--dry-run]
 *   node scripts/import-question-bank.ts --source <key> --path <folder> --publish-approved [--dry-run]
 *
 * The settings are read from .local/imports/<key>.settings.json, or from --settings <file>. The database is the one in
 * DATABASE_URL (.env.local). Writing to a database that is not on this computer also needs --confirm-target <database host>.
 */
const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const importsFolder = join(repositoryRoot, ".local", "imports");

function readOptions() {
  const { values } = parseArgs({ options: {
    source: { type: "string" }, path: { type: "string" }, settings: { type: "string" }, "confirm-target": { type: "string" },
    "dry-run": { type: "boolean", default: false }, "publish-approved": { type: "boolean", default: false },
  } });
  const { source, path } = values;
  if (!source || !path) throw new Error("Usage: node scripts/import-question-bank.ts --source <key> --path <folder> [--publish-approved] [--dry-run]");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(source)) throw new Error("--source must be lowercase letters, numbers and hyphens.");
  const folder = resolve(path);
  const settingsPath = values.settings ? resolve(values.settings) : join(importsFolder, `${source}.settings.json`);
  for (const file of [folder, settingsPath]) requirePrivatePath(file);
  if (!existsSync(folder)) throw new Error("The package folder does not exist.");
  return { sourceKey: source, folder, settingsPath, dryRun: values["dry-run"], publish: values["publish-approved"], confirmedTarget: values["confirm-target"] };
}

/** The repository is public: private material may be outside it or in its git-ignored imports folder, nowhere else. */
function requirePrivatePath(path: string) {
  const isInside = (folder: string) => { const step = relative(folder, path); return step === "" || (!step.startsWith("..") && step !== path); };
  if (isInside(repositoryRoot) && !isInside(importsFolder)) throw new Error("Keep the package and its settings outside the repository or in .local/imports/.");
}

async function run(): Promise<void> {
  const { confirmedTarget, ...options } = readOptions();
  nextEnvironment.loadEnvConfig(repositoryRoot, true, { info: () => undefined, error: console.error });
  const databaseUrl = resolveSessionDatabaseUrl(process.env);
  if (!databaseUrl) throw new Error("DATABASE_URL is required (in .env.local or the environment).");
  const target = describeDatabaseTarget(databaseUrl);
  console.log(`Database: ${target.host} · ${target.database} (${target.kind}).`);
  if (target.kind === "shared" && !options.dryRun && confirmedTarget !== target.host) {
    throw new Error(`This is a shared database. Try --dry-run first. To write to it, add --confirm-target ${target.host}`);
  }

  // The importer uses the application's own rules, so it is loaded the way the application is: with the "@/" alias.
  const server = await createServer({
    root: repositoryRoot, configFile: false, logLevel: "error", appType: "custom", optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    resolve: { alias: {
      "@": join(repositoryRoot, "src"),
      // Only a marker that stops browser bundles; its Node entry throws outside React's server build.
      "server-only": join(repositoryRoot, "node_modules", "server-only", "empty.js"),
    } },
  });
  try {
    const { runImport } = await server.ssrLoadModule("/src/features/content-import/server/run-import.ts") as typeof ImportModule;
    console.log(`\n${await runImport({ ...options, databaseUrl })}`);
  } finally {
    await server.close();
  }
}

run().catch((error: unknown) => {
  // A database error can quote the rejected row, so only our own errors are shown in full.
  const isOwnError = error instanceof Error && !error.constructor.name.startsWith("Prisma") && !("cause" in error);
  console.error(isOwnError ? error.message : `The import failed and nothing was written (${error instanceof Error ? error.constructor.name : "unknown error"}).`);
  if (error instanceof Error && "problems" in error && Array.isArray(error.problems)) {
    console.error(error.problems.slice(0, 200).map((problem) => `- ${String(problem)}`).join("\n"));
  }
  process.exitCode = 1;
});
