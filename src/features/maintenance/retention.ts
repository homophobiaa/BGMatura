import type { PrismaClient } from "../../generated/prisma/client.ts";
import { removeStaleAccountData } from "../account/data-removal.ts";
import { removeExpiredAnonymousAttempts } from "../attempts/retention.ts";

// No framework imports here, so scripts/remove-stale-accounts.ts can run this under plain Node.

/**
 * Deletes the data whose keeping time has passed: expired sessions, accounts inactive for two years, and anonymous
 * attempts nobody can open any more. Running it twice does no harm; the second run finds nothing.
 */
export async function removeExpiredData(database: PrismaClient, now: Date = new Date()) {
  const accounts = await removeStaleAccountData(database, now);
  const attempts = await removeExpiredAnonymousAttempts(database, now);
  return { ...accounts, ...attempts };
}
