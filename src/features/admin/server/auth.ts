import "server-only";
import { betterAuth, APIError } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import type { PrismaClient } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import { getAdminEnvironment, type AdminEnvironment } from "./environment";

/**
 * One Google sign-in for administrators and, optionally, students. Any verified Google account may sign in; whether
 * it is an administrator is decided separately and on every request from the `ADMIN_EMAILS` allowlist (see
 * `roleForEmail`), so signing in grants no admin access. No test plugins, password sign-in, registration form, or
 * account linking.
 */
export function createAdminAuth(database: PrismaClient, environment: AdminEnvironment) {
  return betterAuth({
    appName: "BG Matura",
    baseURL: environment.BETTER_AUTH_URL,
    secret: environment.BETTER_AUTH_SECRET,
    trustedOrigins: [new URL(environment.BETTER_AUTH_URL).origin],
    database: prismaAdapter(database, { provider: "postgresql", transaction: true }),
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: {
        clientId: environment.GOOGLE_CLIENT_ID,
        clientSecret: environment.GOOGLE_CLIENT_SECRET,
        accessType: "online",
        includeGrantedScopes: false,
        mapProfileToUser(profile) {
          if (profile.email_verified !== true) {
            throw new APIError("FORBIDDEN", { message: "A verified Google email is required." });
          }
          return { name: profile.name };
        },
      },
    },
    session: { expiresIn: 12 * 60 * 60, updateAge: 60 * 60, cookieCache: { enabled: false } },
    account: { accountLinking: { enabled: false }, encryptOAuthTokens: true, storeAccountCookie: false },
    user: { changeEmail: { enabled: false }, deleteUser: { enabled: false } },
    advanced: { useSecureCookies: new URL(environment.BETTER_AUTH_URL).protocol === "https:" },
    // Counted in the database (AuthRateLimit), so every server instance shares one limit per client IP and path.
    // Better Auth's own rule keeps sign-in at 3 requests per 10 seconds; the callback and sign-out get explicit
    // limits, and everything else 60 per minute. See the authentication document.
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/callback/*": { window: 60, max: 10 },
        "/sign-out": { window: 60, max: 10 },
      },
    },
    logger: { disabled: true },
    databaseHooks: {
      user: {
        // Only verified Google emails, and never a profile image: the name and email are all that is kept.
        create: { before: (user) => {
          if (!user.emailVerified) {
            throw new APIError("FORBIDDEN", { message: "A verified Google email is required." });
          }
          return Promise.resolve({ data: { ...user, image: null } });
        } },
      },
      account: { create: { before: (account) => {
        if (account.providerId !== "google") throw new APIError("FORBIDDEN", { message: "Provider is not permitted." });
        return Promise.resolve();
      } } },
    },
  });
}

let auth: ReturnType<typeof createAdminAuth> | undefined;

export function getAdminAuth() {
  auth ??= createAdminAuth(getDatabase(), getAdminEnvironment());
  return auth;
}
