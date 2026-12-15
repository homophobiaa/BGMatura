import type { PrismaClient } from "../../generated/prisma/client.ts";

// No framework imports here, so the retention script can run this under plain Node.

/**
 * Deletes anonymous attempts (never linked to an account) whose `accessUntil` has passed. From that moment the
 * attempt cannot be opened by anyone: the browser token stops working (see `persistence.ts`), so keeping it would
 * only store data nobody can reach. Their questions and answers go with them (cascade). Attempts linked to an
 * account follow the account's retention instead (`removeStaleAccountData`). The privacy notice states 30 days.
 */
export async function removeExpiredAnonymousAttempts(database: PrismaClient, now: Date = new Date()) {
  const removed = await database.attempt.deleteMany({ where: { userId: null, accessUntil: { lt: now } } });
  return { expiredAnonymousAttempts: removed.count };
}
