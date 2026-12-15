import "server-only";
import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { testUtils } from "better-auth/plugins";
import type { PrismaClient } from "@/generated/prisma/client";
import { getAdminEnvironment, hasAdminConfiguration, isApprovedAdmin } from "./environment";

type Environment = Record<string, string | undefined>;

const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];

/**
 * Local editor sign-in lets a developer open the admin panel before Google credentials exist (#203).
 * It is a development convenience only, so every condition must hold:
 * - a `next dev` server (`NODE_ENV` is "development"; every production build sets "production"),
 * - the explicit `LOCAL_EDITOR_SIGN_IN=1` flag,
 * - a configured `LOCAL_EDITOR_EMAIL` that is on `ADMIN_EMAILS`, so roles still come only from the allowlist.
 * The request host is checked separately (`isLoopbackRequest`).
 */
export function localEditorEmail(environment: Environment = process.env): string | null {
  if (environment.NODE_ENV !== "development") return null;
  if (environment.LOCAL_EDITOR_SIGN_IN !== "1") return null;
  if (!hasAdminConfiguration(environment)) return null;
  const email = environment.LOCAL_EDITOR_EMAIL?.trim().toLowerCase();
  if (!email) return null;
  const { ADMIN_EMAILS } = getAdminEnvironment(environment);
  return isApprovedAdmin(email, true, ADMIN_EMAILS) ? email : null;
}

export function isLoopbackRequest(url: URL): boolean {
  return loopbackHosts.includes(url.hostname);
}

/**
 * Mint a real Better Auth session for the local editor, signed with the app's own secret and stored in the
 * same tables, so the rest of the app treats it exactly like a Google sign-in. Uses Better Auth's test helpers,
 * which is why it must never be reachable outside local development.
 */
export async function createLocalEditorSession(database: PrismaClient, email: string, environment: Environment = process.env) {
  const { BETTER_AUTH_URL, BETTER_AUTH_SECRET } = getAdminEnvironment(environment);
  const auth = betterAuth({
    baseURL: BETTER_AUTH_URL, secret: BETTER_AUTH_SECRET,
    database: prismaAdapter(database, { provider: "postgresql", transaction: true }),
    session: { expiresIn: 12 * 60 * 60, cookieCache: { enabled: false } },
    advanced: { useSecureCookies: false }, logger: { disabled: true },
    plugins: [testUtils()],
  });
  const context = await auth.$context;
  const existing = await database.user.findUnique({ where: { email }, select: { id: true } });
  const userId = existing?.id ?? (await context.test.saveUser(
    context.test.createUser({ id: randomUUID(), email, emailVerified: true, name: "Локален редактор" }),
  )).id;
  return context.test.login({ userId });
}
