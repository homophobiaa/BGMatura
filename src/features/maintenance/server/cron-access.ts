import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";

const minimumSecretLength = 32;

/**
 * Whether a request comes from the host's scheduler, which sends `Authorization: Bearer <CRON_SECRET>`.
 * Without a long enough CRON_SECRET nobody is let in. Digests make the comparison independent of the length sent.
 */
export function isScheduledRequest(headers: Headers, environment: Record<string, string | undefined> = process.env): boolean {
  const secret = environment.CRON_SECRET;
  if (!secret || secret.length < minimumSecretLength) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(headers.get("authorization") ?? ""), digest(`Bearer ${secret}`));
}
