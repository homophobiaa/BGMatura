// Retention job: expired sessions, accounts inactive for two years, and anonymous attempts past their 30-day access
// are deleted. Run it on a schedule (daily is plenty).
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { removeStaleAccountData } from "../src/features/account/data-removal.ts";
import { removeExpiredAnonymousAttempts } from "../src/features/attempts/retention.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
try {
  const accounts = await removeStaleAccountData(database);
  const attempts = await removeExpiredAnonymousAttempts(database);
  console.log(`Removed ${accounts.expiredSessions} expired sessions, ${accounts.inactiveAccounts} inactive accounts ` +
    `and ${attempts.expiredAnonymousAttempts} expired anonymous attempts.`);
} finally {
  await database.$disconnect();
}
