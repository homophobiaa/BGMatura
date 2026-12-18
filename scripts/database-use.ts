import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { describeDatabaseTarget, findSharedDatabaseProblems } from "./database-target.ts";
import { getLocalDatabaseSettings, repositoryRoot } from "./local-database.ts";

/**
 * Chooses which database this copy of BG Matura uses, by setting DATABASE_URL (the application's connection) and
 * DIRECT_URL (migrations) in the gitignored .env.local:
 *
 *   npm run db:use -- local    the project-local PostgreSQL on 127.0.0.1:55432 (npm run db:start)
 *   npm run db:use -- shared   the shared development database, from SHARED_DATABASE_URL (pooled) and
 *                              SHARED_DIRECT_URL (direct) in .env.local
 *   npm run db:use -- status   which one is in use
 *   npm run db:use -- check    validates the shared URLs without changing anything (Setup.bat passes new ones in
 *                              the environment before storing them)
 *
 * Only these two names are changed; every other line of .env.local is kept. Nothing is printed except hosts and
 * database names: connection URLs contain passwords. See documentation/DATABASE.md.
 */

const environmentPath = join(repositoryRoot, ".env.local");

/** Parses KEY=value lines; comments and blank lines are ignored. */
export function readEnvironmentValues(text: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(line);
    if (match?.[1] !== undefined && match[2] !== undefined) values.set(match[1], match[2].trim());
  }
  return values;
}

/** Sets values: replaces the line of an existing name in place, appends missing names at the end. */
export function setEnvironmentValues(text: string, values: Record<string, string>): string {
  const remaining = new Map(Object.entries(values));
  const lines = text.split(/\r?\n/).map((line) => {
    const name = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line)?.[1];
    if (name === undefined || !remaining.has(name)) return line;
    const value = remaining.get(name);
    remaining.delete(name);
    return `${name}=${value}`;
  });
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  for (const [name, value] of remaining) lines.push(`${name}=${value}`);
  return `${lines.join("\n")}\n`;
}

function describe(value: string | undefined): string {
  if (!value) return "not set";
  try {
    const target = describeDatabaseTarget(value);
    return `${target.kind} · ${target.host} · ${target.database}`;
  } catch {
    return "not a valid PostgreSQL URL";
  }
}

async function run(): Promise<void> {
  const choice = process.argv[2] ?? "status";
  const text = existsSync(environmentPath) ? readFileSync(environmentPath, "utf8") : "";
  const values = readEnvironmentValues(text);

  if (choice === "status") {
    console.log(`Application (DATABASE_URL): ${describe(values.get("DATABASE_URL"))}`);
    console.log(`Migrations (DIRECT_URL):    ${describe(values.get("DIRECT_URL") ?? values.get("DATABASE_URL"))}`);
    return;
  }

  // Values in the environment win, so Setup.bat can check URLs before writing them to .env.local.
  const sharedPooled = process.env.SHARED_DATABASE_URL ?? values.get("SHARED_DATABASE_URL") ?? "";
  const sharedDirect = process.env.SHARED_DIRECT_URL ?? values.get("SHARED_DIRECT_URL") ?? "";

  if (choice === "check") {
    const problems = !sharedPooled || !sharedDirect
      ? ["SHARED_DATABASE_URL and SHARED_DIRECT_URL are both needed."]
      : findSharedDatabaseProblems(sharedPooled, sharedDirect);
    if (problems.length > 0) throw new Error(`The shared database URLs are not usable:\n- ${problems.join("\n- ")}`);
    console.log(`Shared database URLs are usable: ${describe(sharedPooled)}.`);
    return;
  }

  let next: Record<string, string>;
  if (choice === "local") {
    const local = await getLocalDatabaseSettings("development");
    next = { DATABASE_URL: local.connectionString, DIRECT_URL: local.connectionString };
  } else if (choice === "shared") {
    const pooled = sharedPooled;
    const direct = sharedDirect;
    if (!pooled || !direct) {
      throw new Error(
        "Add SHARED_DATABASE_URL (pooled) and SHARED_DIRECT_URL (direct) to .env.local first; " +
          "ask the project owner for them, or run Setup.bat on Windows. See documentation/DATABASE.md.",
      );
    }
    const problems = findSharedDatabaseProblems(pooled, direct);
    if (problems.length > 0) throw new Error(`The shared database URLs are not usable:\n- ${problems.join("\n- ")}`);
    next = { DATABASE_URL: pooled, DIRECT_URL: direct };
  } else {
    throw new Error("Usage: npm run db:use -- local | shared | status | check");
  }

  writeFileSync(environmentPath, setEnvironmentValues(text, next), { mode: 0o600 });
  console.log(`BG Matura now uses the ${choice} database: ${describe(next.DATABASE_URL)}.`);
  console.log("Restart a running dev server to pick it up.");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  run().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Could not switch the database.");
    process.exitCode = 1;
  });
}
