import "server-only";
import { z } from "zod";

// Google credentials are optional: without them administrators sign in with a password and student sign-in is off.
const requiredNames = ["BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "ADMIN_EMAILS"] as const;

export class AdminConfigurationError extends Error {
  constructor() { super("Admin authentication is not configured. Check the documented server environment variables."); }
}

function isAuthOrigin(value: string) {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password && !url.search && !url.hash && url.pathname === "/" &&
    (url.protocol === "https:" || (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)));
}

/** An optional setting where an empty value (as in `.env.example`) means "not set". */
const optionalSetting = z.string().trim().optional().transform((value) => value === "" ? undefined : value);

const schema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().refine(isAuthOrigin),
  GOOGLE_CLIENT_ID: optionalSetting,
  GOOGLE_CLIENT_SECRET: optionalSetting,
  // Which request header holds the real client IP for rate limiting, and which proxy addresses to skip in it.
  // Must name a header the host's proxy sets or overwrites; see documentation/FEATURES/admin-authentication.md.
  CLIENT_IP_HEADER: optionalSetting.transform((value) => (value ?? "x-forwarded-for").toLowerCase()).pipe(z.string().regex(/^[a-z0-9-]+$/)),
  TRUSTED_PROXIES: z.string().optional().transform((value) => (value ?? "").split(",").map((entry) => entry.trim()).filter(Boolean)),
  ADMIN_EMAILS: z.string().transform((value) => value.split(",").map((email) => email.trim().toLowerCase()))
    .pipe(z.array(z.email()).min(1)),
});

export type AdminEnvironment = z.infer<typeof schema>;

export function hasAdminConfiguration(environment: Record<string, string | undefined> = process.env): boolean {
  return requiredNames.every((name) => Boolean(environment[name]));
}

/** Google sign-in (students, and optionally administrators) is available only when both credentials are set. */
export function isGoogleSignInConfigured(environment: { GOOGLE_CLIENT_ID?: string | undefined; GOOGLE_CLIENT_SECRET?: string | undefined; [name: string]: unknown } = process.env): boolean {
  return Boolean(environment.GOOGLE_CLIENT_ID?.trim() && environment.GOOGLE_CLIENT_SECRET);
}

export function getAdminEnvironment(environment: Record<string, string | undefined> = process.env): AdminEnvironment {
  const parsed = schema.safeParse(environment);
  if (!parsed.success) throw new AdminConfigurationError();
  return parsed.data;
}

export function isApprovedAdmin(email: string, verified: boolean, emails = getAdminEnvironment().ADMIN_EMAILS): boolean {
  return verified && emails.includes(email.trim().toLowerCase());
}

export type AuthRole = "admin" | "student";

/**
 * The role of a signed-in account. It is worked out only from the server-side allowlist, again on every
 * request, and never from anything the browser sends or a stored value, so removing an email from
 * `ADMIN_EMAILS` demotes that person to a student on their next request.
 */
export function roleForEmail(email: string, verified: boolean, emails = getAdminEnvironment().ADMIN_EMAILS): AuthRole {
  return isApprovedAdmin(email, verified, emails) ? "admin" : "student";
}
