import "server-only";
import { betterAuth, APIError } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import type { PrismaClient } from "@/generated/prisma/client";
import { brandName } from "@/lib/brand";
import { getDatabase } from "@/server/database";
import { credentialProviderId, maximumPasswordLength, minimumPasswordLength } from "../password-accounts";
import { getAdminEnvironment, isApprovedAdmin, isGoogleSignInConfigured, type AdminEnvironment } from "./environment";

/**
 * Sign-in for administrators and, optionally, students.
 * - Students sign in only with Google, when Google credentials are configured.
 * - Administrators may also use an email and password. There is no sign-up: a password account is created only by
 *   `npm run admin:password` for an email on `ADMIN_EMAILS` (see `password-accounts.ts`), the account hook below
 *   refuses any other credential account, and the session hook refuses a password sign-in for emails that are not
 *   (or no longer) on the allowlist.
 * Whether someone is an administrator is decided separately on every request from `ADMIN_EMAILS` (see
 * `roleForEmail`), so signing in grants no admin access by itself. No test plugins or account linking.
 */
export function createAdminAuth(database: PrismaClient, environment: AdminEnvironment) {
  return betterAuth({
    appName: brandName,
    baseURL: environment.BETTER_AUTH_URL,
    secret: environment.BETTER_AUTH_SECRET,
    trustedOrigins: [new URL(environment.BETTER_AUTH_URL).origin],
    database: prismaAdapter(database, { provider: "postgresql", transaction: true }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      autoSignIn: false,
      minPasswordLength: minimumPasswordLength,
      maxPasswordLength: maximumPasswordLength,
      // No `sendResetPassword`, so the reset-by-email endpoints stay disabled: passwords are reset by an operator.
    },
    socialProviders: isGoogleSignInConfigured(environment) ? {
      google: {
        clientId: environment.GOOGLE_CLIENT_ID ?? "",
        clientSecret: environment.GOOGLE_CLIENT_SECRET ?? "",
        accessType: "online",
        includeGrantedScopes: false,
        mapProfileToUser(profile) {
          if (profile.email_verified !== true) {
            throw new APIError("FORBIDDEN", { message: "A verified Google email is required." });
          }
          return { name: profile.name };
        },
      },
    } : {},
    session: { expiresIn: 12 * 60 * 60, updateAge: 60 * 60, cookieCache: { enabled: false } },
    account: { accountLinking: { enabled: false }, encryptOAuthTokens: true, storeAccountCookie: false },
    user: { changeEmail: { enabled: false }, deleteUser: { enabled: false } },
    advanced: {
      useSecureCookies: new URL(environment.BETTER_AUTH_URL).protocol === "https:",
      // The rate limit counts per client IP, so the IP must come from a header the client cannot forge.
      ipAddress: { ipAddressHeaders: [environment.CLIENT_IP_HEADER], trustedProxies: environment.TRUSTED_PROXIES },
    },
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
        // Password guessing: 5 attempts per 5 minutes per client IP, shared across server instances.
        "/sign-in/email": { window: 300, max: 5 },
      },
    },
    logger: { disabled: true },
    databaseHooks: {
      session: {
        // Password sign-in is for administrators only. Checked when the session is created, after Better Auth has
        // validated the input and verified the password, so every other failure looks exactly like a wrong
        // password and nothing reveals which emails are administrators; only someone who already knows the
        // password of a removed administrator sees this refusal.
        create: { before: async (session, context) => {
          if (context?.path !== "/sign-in/email") return;
          const owner = await database.user.findUnique({ where: { id: session.userId }, select: { email: true, emailVerified: true } });
          if (owner && isApprovedAdmin(owner.email, owner.emailVerified, environment.ADMIN_EMAILS)) return;
          throw new APIError("UNAUTHORIZED", { message: "Invalid email or password", code: "INVALID_EMAIL_OR_PASSWORD" });
        } },
      },
      user: {
        // Only verified Google emails, and never a profile image: the name and email are all that is kept.
        create: { before: (user) => {
          if (!user.emailVerified) {
            throw new APIError("FORBIDDEN", { message: "A verified Google email is required." });
          }
          return Promise.resolve({ data: { ...user, image: null } });
        } },
      },
      account: { create: { before: async (account) => {
        if (account.providerId === "google" && isGoogleSignInConfigured(environment)) return;
        if (account.providerId === credentialProviderId) {
          // Defence in depth: whatever path tries to add a password, only an allowlisted administrator may have one.
          const owner = await database.user.findUnique({ where: { id: account.userId }, select: { email: true, emailVerified: true } });
          if (owner && isApprovedAdmin(owner.email, owner.emailVerified, environment.ADMIN_EMAILS)) return;
        }
        throw new APIError("FORBIDDEN", { message: "Provider is not permitted." });
      } } },
    },
  });
}

let auth: ReturnType<typeof createAdminAuth> | undefined;

export function getAdminAuth() {
  auth ??= createAdminAuth(getDatabase(), getAdminEnvironment());
  return auth;
}
