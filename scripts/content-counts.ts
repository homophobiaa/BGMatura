import pg from "pg";

import { getLocalDatabaseSettings } from "./local-database.ts";

/**
 * Prints the number of study-content records in the project-local development database, in total and
 * published, as one line of JSON. Read-only. The Windows launchers (Setup.bat, Seed.bat) use it to show
 * what a seed added; it never reads DATABASE_URL, so it only ever looks at the local database.
 *
 * Usage: node scripts/content-counts.ts
 * Output: {"tables":[{"table":"Author","total":17,"published":17}, ...]}
 */
const contentTables = ["Author", "Work", "Topic", "Lesson", "Question", "Exam"] as const;

async function run(): Promise<void> {
  const { connectionString } = await getLocalDatabaseSettings("development");
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const tables = [];
    for (const table of contentTables) {
      // Table names come from the fixed list above, never from input.
      const result = await client.query<{ total: number; published: number }>(
        `SELECT count(*)::int AS total, count(*) FILTER (WHERE status = 'PUBLISHED')::int AS published FROM "${table}"`,
      );
      tables.push({ table, total: result.rows[0]?.total ?? 0, published: result.rows[0]?.published ?? 0 });
    }
    console.log(JSON.stringify({ tables }));
  } finally {
    await client.end();
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Could not count the content records.");
  process.exitCode = 1;
});
