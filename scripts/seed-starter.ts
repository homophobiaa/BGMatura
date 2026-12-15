import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { seedStarterContent } from "../prisma/starter-content/seed.ts";
import { getLocalDatabaseSettings } from "./local-database.ts";

/**
 * Seeds the starter study content into the project-local development database only. Like the
 * demo seed it never reads DATABASE_URL, so it cannot reach a hosted or production database.
 *
 * Usage: npm run db:seed:starter              (published, for the development phase)
 *        npm run db:seed:starter -- --draft   (drafts with unreviewed questions, for editors)
 */
async function run(): Promise<void> {
  const unknownArguments = process.argv.slice(2).filter((argument) => argument !== "--draft");
  if (unknownArguments.length > 0) throw new Error(`Unknown option: ${unknownArguments.join(" ")}. Only --draft is supported.`);

  const { connectionString } = await getLocalDatabaseSettings("development");
  const database = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const result = await seedStarterContent(database, { publish: !process.argv.includes("--draft") });
    console.log(`Starter content: ${result.created} created, ${result.skipped} already present.`);
    console.log("Note: this content is AI-drafted and must be rechecked by an editor before launch.");
  } finally {
    await database.$disconnect();
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Starter seed failed.");
  process.exitCode = 1;
});
