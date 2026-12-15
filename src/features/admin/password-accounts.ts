import { randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { PrismaClient } from "../../generated/prisma/client.ts";

// No framework imports here, so `scripts/admin-password.ts` can run this under plain Node.

/**
 * Better Auth's provider id for email-and-password accounts. Password sign-in exists only for administrators:
 * there is no sign-up form, and the auth configuration refuses a credential account for any email that is
 * not on `ADMIN_EMAILS` (see `auth.ts`), so this module is the only way such an account comes to exist.
 */
export const credentialProviderId = "credential";

export const minimumPasswordLength = 12;
export const maximumPasswordLength = 128;

export class AdminPasswordError extends Error {}

/** 18 random bytes as base64url: 24 characters, about 144 bits. */
export function generateAdminPassword(): string {
  return randomBytes(18).toString("base64url");
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function requireAllowlisted(email: string, adminEmails: readonly string[]): void {
  if (!adminEmails.map(normalizeEmail).includes(email)) {
    throw new AdminPasswordError(`${email} is not on ADMIN_EMAILS. Add it there first; passwords are for administrators only.`);
  }
}

/**
 * Creates or replaces the password of an allowlisted administrator, creating the user if needed. The address is
 * marked verified because the operator vouches for it by putting it on the allowlist. Every existing session of
 * that user is ended, so a reset also signs out anyone who knew the old password.
 */
export async function setAdminPassword(database: PrismaClient, input: { email: string; password: string; adminEmails: readonly string[] }) {
  const email = normalizeEmail(input.email);
  requireAllowlisted(email, input.adminEmails);
  if (input.password.length < minimumPasswordLength || input.password.length > maximumPasswordLength) {
    throw new AdminPasswordError(`The password must be ${minimumPasswordLength}–${maximumPasswordLength} characters long.`);
  }
  const passwordHash = await hashPassword(input.password);

  return database.$transaction(async (transaction) => {
    const user = await transaction.user.upsert({
      where: { email },
      create: { id: randomUUID(), email, name: "Редактор", emailVerified: true },
      update: { emailVerified: true },
      select: { id: true },
    });
    await transaction.account.upsert({
      where: { providerId_accountId: { providerId: credentialProviderId, accountId: user.id } },
      create: { id: randomUUID(), providerId: credentialProviderId, accountId: user.id, userId: user.id, password: passwordHash },
      update: { password: passwordHash },
    });
    const endedSessions = await transaction.session.deleteMany({ where: { userId: user.id } });
    return { userId: user.id, endedSessions: endedSessions.count };
  });
}

/** Removes an administrator's password and ends their sessions. Their Google sign-in, if any, is untouched. */
export async function revokeAdminPassword(database: PrismaClient, email: string) {
  const normalized = normalizeEmail(email);
  return database.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({ where: { email: normalized }, select: { id: true } });
    if (!user) return { removed: false, endedSessions: 0 };
    const removed = await transaction.account.deleteMany({ where: { userId: user.id, providerId: credentialProviderId } });
    const endedSessions = await transaction.session.deleteMany({ where: { userId: user.id } });
    return { removed: removed.count > 0, endedSessions: endedSessions.count };
  });
}
