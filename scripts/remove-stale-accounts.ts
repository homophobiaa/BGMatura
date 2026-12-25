// Retention job: expired sessions, accounts inactive for two years, and anonymous attempts past their 30-day access
// are deleted. The hosted site does this daily by itself (vercel.json); use this to run it by hand.
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { removeExpiredData } from "../src/features/maintenance/retention.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
try {
  const removed = await removeExpiredData(database);
  console.log(`Removed ${removed.expiredSessions} expired sessions, ${removed.inactiveAccounts} inactive accounts ` +
    `and ${removed.expiredAnonymousAttempts} expired anonymous attempts.`);
} finally {
  await database.$disconnect();
}
