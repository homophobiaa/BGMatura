import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { postgresExecutable, repositoryRoot } from "./local-database.ts";
import { resolveSessionDatabaseUrl } from "./database-target.ts";
import { libpqEnvironment } from "./postgres-connection.ts";

/**
 * Logical backup of the database at DATABASE_URL (through its DIRECT_URL when set), in pg_dump's custom format (compressed; restorable table by
 * table with pg_restore). Complements the provider's point-in-time restore (see documentation/BACKUP_RECOVERY.md).
 *
 * Usage: npm run db:backup                      (writes .local/backups/bgmatura-<time>.dump, gitignored)
 *        npm run db:backup -- --out <file>
 * The file contains student accounts and attempts: keep it encrypted and access-controlled, and delete it when no
 * longer needed. The connection URL is passed in the environment, never on the command line, so it does not
 * appear in process listings.
 */
// pg_dump needs a real session, so the direct connection is used when a pooled DATABASE_URL has one beside it.
const connectionString = resolveSessionDatabaseUrl(process.env);
if (!connectionString) throw new Error("DATABASE_URL is required.");

const outIndex = process.argv.indexOf("--out");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const output = outIndex > 0 && process.argv[outIndex + 1]
  ? process.argv[outIndex + 1] ?? ""
  : join(repositoryRoot, ".local", "backups", `bgmatura-${stamp}.dump`);
mkdirSync(join(output, ".."), { recursive: true, mode: 0o700 });

execFileSync(postgresExecutable("pg_dump"), ["--format=custom", "--no-owner", "--no-privileges", "--file", output], {
  env: { ...process.env, ...libpqEnvironment(connectionString) },
  stdio: "inherit",
});
console.log(`Backup written to ${output}.`);
