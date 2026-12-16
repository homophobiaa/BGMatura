import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";

import { getLocalDatabaseSettings, postgresExecutable } from "./local-database.ts";
import { libpqEnvironment } from "./postgres-connection.ts";

/**
 * Backup and restore drill (#147). Restores into a throwaway database on the project-local development cluster
 * only, never on another host, and checks the copy:
 *
 * - Without arguments it backs up the local development database and restores that backup. The dump and the
 *   source fingerprints come from one exported snapshot, so the comparison is exact even while the site writes.
 *   Every table (content, questions, exams, attempts, accounts, migrations) must match row for row.
 * - With `--dump <file>` (for example a production backup copied here) it restores that file and runs the
 *   consistency checks only, since there is no source to compare with.
 *
 * Usage: npm run db:restore:drill [-- --dump <file>] [-- --keep]   (--keep leaves the scratch database for inspection)
 */
type Fingerprint = { table: string; rows: number; hash: string };

async function fingerprints(client: pg.Client): Promise<Fingerprint[]> {
  const tables = await client.query<{ name: string }>(
    "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name",
  );
  const result: Fingerprint[] = [];
  for (const { name } of tables.rows) {
    // The name comes from the database catalog; quote it as an identifier.
    const identifier = `"${name.replaceAll('"', '""')}"`;
    const row = await client.query<{ rows: number; hash: string }>(
      `SELECT count(*)::int AS rows, md5(coalesce(string_agg(t::text, E'\\n' ORDER BY t::text), '')) AS hash FROM ${identifier} t`,
    );
    result.push({ table: name, rows: row.rows[0]?.rows ?? 0, hash: row.rows[0]?.hash ?? "" });
  }
  return result;
}

/** Problems that would make a restored database unsafe to run the site on. */
async function consistencyProblems(client: pg.Client): Promise<string[]> {
  const problems: string[] = [];
  const migrations = await client.query<{ unfinished: number }>(
    "SELECT count(*)::int AS unfinished FROM _prisma_migrations WHERE finished_at IS NULL OR rolled_back_at IS NOT NULL",
  );
  if ((migrations.rows[0]?.unfinished ?? 0) > 0) problems.push("unfinished or rolled-back migrations");
  const results = await client.query<{ missing: number }>(
    `SELECT count(*)::int AS missing FROM "Attempt" WHERE state = 'SUBMITTED' AND (result IS NULL OR "completedAt" IS NULL)`,
  );
  if ((results.rows[0]?.missing ?? 0) > 0) problems.push("submitted attempts without a stored result");
  const gaps = await client.query<{ broken: number }>(
    `SELECT count(*)::int AS broken FROM (
       SELECT "attemptId" FROM "AttemptQuestion" GROUP BY "attemptId" HAVING max(position) + 1 <> count(*)
     ) gaps`,
  );
  if ((gaps.rows[0]?.broken ?? 0) > 0) problems.push("attempts whose question positions have gaps");
  return problems;
}

async function run(): Promise<void> {
  const options = process.argv.slice(2);
  const keep = options.includes("--keep");
  const dumpIndex = options.indexOf("--dump");
  const providedDump = dumpIndex >= 0 ? options[dumpIndex + 1] : undefined;
  if (dumpIndex >= 0 && !providedDump) throw new Error("--dump needs a file path.");

  const local = await getLocalDatabaseSettings("development");
  const adminUrl = new URL(local.connectionString);
  adminUrl.pathname = "/postgres";
  const scratchName = `bgmatura_restore_drill_${randomBytes(4).toString("hex")}`;
  const scratchUrl = new URL(local.connectionString);
  scratchUrl.pathname = `/${scratchName}`;
  const workDirectory = mkdtempSync(join(tmpdir(), "bgmatura-drill-"));
  const dumpFile = providedDump ?? join(workDirectory, "backup.dump");

  let sourceFingerprints: Fingerprint[] | null = null;
  if (!providedDump) {
    const source = new pg.Client({ connectionString: local.connectionString });
    await source.connect();
    try {
      await source.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
      const snapshot = (await source.query<{ id: string }>("SELECT pg_export_snapshot() AS id")).rows[0]?.id ?? "";
      execFileSync(postgresExecutable("pg_dump"), ["--format=custom", "--no-owner", "--no-privileges", `--snapshot=${snapshot}`, "--file", dumpFile], {
        env: { ...process.env, ...libpqEnvironment(local.connectionString) }, stdio: "inherit",
      });
      sourceFingerprints = await fingerprints(source);
      await source.query("COMMIT");
    } finally {
      await source.end();
    }
    console.log(`Backed up the local development database (${sourceFingerprints.length} tables).`);
  }

  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    // The scratch name is generated above from fixed text and random hex, never from input.
    await admin.query(`CREATE DATABASE "${scratchName}"`);
    try {
      const started = Date.now();
      execFileSync(postgresExecutable("pg_restore"), ["--no-owner", "--no-privileges", "--exit-on-error", "--dbname", scratchName, dumpFile], {
        env: { ...process.env, ...libpqEnvironment(scratchUrl.toString()) }, stdio: "inherit",
      });
      console.log(`Restored into ${scratchName} in ${((Date.now() - started) / 1000).toFixed(1)} s.`);

      const restored = new pg.Client({ connectionString: scratchUrl.toString() });
      await restored.connect();
      let failures: string[];
      try {
        const restoredFingerprints = await fingerprints(restored);
        failures = await consistencyProblems(restored);
        if (sourceFingerprints) {
          const byTable = new Map(restoredFingerprints.map((entry) => [entry.table, entry]));
          for (const expected of sourceFingerprints) {
            const actual = byTable.get(expected.table);
            if (!actual) failures.push(`${expected.table}: missing after restore`);
            else if (actual.rows !== expected.rows || actual.hash !== expected.hash) {
              failures.push(`${expected.table}: ${expected.rows} rows before, ${actual.rows} after, contents differ`);
            }
          }
        }
        for (const entry of restoredFingerprints) console.log(`  ${entry.table.padEnd(22)} ${String(entry.rows).padStart(6)} rows`);
      } finally {
        await restored.end();
      }
      if (failures.length > 0) throw new Error(`Restore drill failed:\n- ${failures.join("\n- ")}`);
      console.log(sourceFingerprints
        ? "Restore drill passed: every table matches the source exactly, and the copy is consistent."
        : "Restore drill passed: the copy is consistent.");
    } finally {
      if (keep) console.log(`Kept ${scratchName}; drop it with DROP DATABASE when done.`);
      else await admin.query(`DROP DATABASE "${scratchName}" WITH (FORCE)`);
    }
  } finally {
    await admin.end();
    if (!keep || providedDump) rmSync(workDirectory, { recursive: true, force: true });
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Restore drill failed.");
  process.exitCode = 1;
});
