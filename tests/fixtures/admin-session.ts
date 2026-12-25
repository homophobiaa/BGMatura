import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { testUtils } from "better-auth/plugins";
import type { PrismaClient } from "../../src/generated/prisma/client";

/**
 * One administrator for each spec that signs in, in each browser project, because specs run side by side in one database.
 * The accessibility spec signs in once for every admin screen it scans.
 */
const adminPrefixes = ["", "password-", "editor-", "questions-", "exams-", ...Array.from({ length: 10 }, (_, screen) => `a11y-${screen}-`)];
const specAdminEmails = ["desktop-chromium", "mobile-chromium", "tablet-chromium"]
  .flatMap((project) => adminPrefixes.map((prefix) => `${prefix}${project}@example.test`));

/** Synthetic credentials, restricted to the isolated test runner. Never imported by src/. */
export const adminTestEnvironment = {
  BETTER_AUTH_SECRET: "bgmatura-test-only-signing-secret-not-for-deployment-2026",
  BETTER_AUTH_URL: "http://127.0.0.1:3102",
  GOOGLE_CLIENT_ID: "test-client.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "test-only-not-a-google-credential",
  ADMIN_EMAILS: ["admin@example.test", "password-admin@example.test", ...specAdminEmails].join(","),
};

/**
 * Mint real Better Auth database sessions and signed cookies without contacting Google. The email alone decides the
 * role, as in production: an address on `ADMIN_EMAILS` is an administrator and any other verified address is a student.
 */
export async function createTestAdmin(database: PrismaClient, email = "admin@example.test", emailVerified = true, name = "Тестов редактор") {
  const auth = betterAuth({
    baseURL: adminTestEnvironment.BETTER_AUTH_URL, secret: adminTestEnvironment.BETTER_AUTH_SECRET,
    database: prismaAdapter(database, { provider: "postgresql", transaction: true }),
    session: { expiresIn: 12 * 60 * 60, cookieCache: { enabled: false } },
    advanced: { useSecureCookies: false }, logger: { disabled: true },
    plugins: [testUtils()],
  });
  const context = await auth.$context;
  const user = await context.test.saveUser(context.test.createUser({ id: randomUUID(), email, emailVerified, name }));
  const login = await context.test.login({ userId: user.id });
  login.headers.set("origin", adminTestEnvironment.BETTER_AUTH_URL);
  return { ...login, cleanup: () => database.user.delete({ where: { id: user.id } }) };
}

/** A signed-in student: a real session for a verified Google account that is not on the admin allowlist. */
export function createTestStudent(database: PrismaClient, email = "student@example.test", emailVerified = true) {
  return createTestAdmin(database, email, emailVerified, "Тестов ученик");
}
