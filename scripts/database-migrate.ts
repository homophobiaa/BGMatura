import { execFileSync, spawnSync } from "node:child_process";
import { join } from "node:path";

import nextEnvironment from "@next/env";

import { assertLocalDatabaseUrl, describeDatabaseTarget, resolveSessionDatabaseUrl } from "./database-target.ts";
import { repositoryRoot } from "./local-database.ts";

/**
 * Runs Prisma migrations with guards for the shared development database:
 *
 *   npm run db:migrate   prisma migrate dev: creates migrations. Local databases only, because it offers to reset
 *                        the database when it detects drift.
 *   npm run db:deploy    prisma migrate deploy: applies committed migrations. Always allowed locally. On a shared
 *                        database only when this checkout's migrations are exactly those on origin/main, so an
 *                        unmerged migration never reaches the database everyone uses.
 *
 * The target is the one prisma7.config.ts uses (resolveSessionDatabaseUrl), from the environment or .env.local.
 */

nextEnvironment.loadEnvConfig(repositoryRoot, true, { info: () => undefined, error: console.error });

function git(args: string[]): string {
  return execFileSync("git", args, { cwd: repositoryRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

/**
 * Returns why this checkout may not deploy to a shared database, or null when it may: its migrations must be
 * exactly those merged into origin/main, committed and unchanged. Any branch passes that rule as long as it does
 * not add or edit migrations, so main's schema can be applied from wherever a developer works.
 */
function findSharedDeployProblem(): string | null {
  if (git(["status", "--porcelain", "--", "prisma"]) !== "") return "prisma/ has uncommitted changes";
  git(["fetch", "--quiet", "origin", "main"]);
  const differences = git(["diff", "--name-only", "origin/main", "--", "prisma/migrations"]);
  if (differences !== "") {
    return "this checkout's migrations differ from origin/main (a new or unmerged migration, or main has newer ones: pull)";
  }
  return null;
}

function runPrisma(args: string[]): number {
  const cli = join(repositoryRoot, "node_modules", "prisma", "build", "index.js");
  const result = spawnSync(process.execPath, [cli, ...args, "--config", "prisma7.config.ts"], {
    cwd: repositoryRoot,
    stdio: "inherit",
  });
  return result.status ?? 1;
}

function run(): number {
  const command = process.argv[2];
  const target = resolveSessionDatabaseUrl(process.env);
  if (!target) throw new Error("DATABASE_URL is required (in .env.local or the environment).");

  if (command === "dev") {
    const local = assertLocalDatabaseUrl(target, "run prisma migrate dev");
    console.log(`Migrating the local database ${local.host} · ${local.database}.`);
    return runPrisma(["migrate", "dev", ...process.argv.slice(3)]);
  }

  if (command === "deploy") {
    const described = describeDatabaseTarget(target);
    if (described.kind === "shared") {
      const problem = findSharedDeployProblem();
      if (problem) {
        throw new Error(
          `Not deploying to the shared database ${described.host}: ${problem}. ` +
            "The shared database only receives migrations merged into main.",
        );
      }
    }
    console.log(`Applying committed migrations to the ${described.kind} database ${described.host} · ${described.database}.`);
    return runPrisma(["migrate", "deploy"]);
  }

  throw new Error("Usage: node scripts/database-migrate.ts dev | deploy");
}

try {
  process.exitCode = run();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Migration failed.");
  process.exitCode = 1;
}
