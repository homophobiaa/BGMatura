import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { adminTestEnvironment, createTestStudent } from "../fixtures/admin-session";
import { getDatabase } from "@/server/database";
import { createAdminAuth } from "@/features/admin/server/auth";
import { requireAdmin } from "@/features/admin/server/authorization";
import { getAdminEnvironment } from "@/features/admin/server/environment";
import {
  AdminPasswordError, credentialProviderId, generateAdminPassword, revokeAdminPassword, setAdminPassword,
} from "@/features/admin/password-accounts";

const database = getDatabase();
const adminEmail = "password-admin@example.test";
const adminEmails = getAdminEnvironment().ADMIN_EMAILS;
const usedIps: string[] = [];

/** A fresh documentation-range client IP per request, so the shared rate limit never couples unrelated checks. */
function freshIp() {
  const octet = () => Math.floor(Math.random() * 250) + 1;
  const ip = `198.18.${octet()}.${octet()}`;
  usedIps.push(ip);
  return ip;
}

function signIn(email: string, password: string, ip = freshIp(), auth = createAdminAuth(database, getAdminEnvironment())) {
  return auth.handler(new Request(`${adminTestEnvironment.BETTER_AUTH_URL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: adminTestEnvironment.BETTER_AUTH_URL, "x-forwarded-for": ip },
    body: JSON.stringify({ email, password }),
  }));
}

function sessionHeaders(response: Response) {
  const cookie = response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  return new Headers({ cookie, origin: adminTestEnvironment.BETTER_AUTH_URL });
}

afterEach(async () => {
  await database.user.deleteMany({ where: { email: adminEmail } });
  await database.rateLimit.deleteMany({ where: { OR: usedIps.splice(0).map((ip) => ({ key: { startsWith: `${ip}|` } })) } });
});

describe("administrator passwords", () => {
  it("refuses a password for anyone who is not on ADMIN_EMAILS, and passwords outside 12–128 characters", async () => {
    await expect(setAdminPassword(database, { email: "student@example.test", password: generateAdminPassword(), adminEmails }))
      .rejects.toBeInstanceOf(AdminPasswordError);
    await expect(setAdminPassword(database, { email: adminEmail, password: "short-pass", adminEmails })).rejects.toBeInstanceOf(AdminPasswordError);
    await expect(setAdminPassword(database, { email: adminEmail, password: "x".repeat(129), adminEmails })).rejects.toBeInstanceOf(AdminPasswordError);
    expect(await database.user.findUnique({ where: { email: "student@example.test" } })).toBeNull();
    expect(generateAdminPassword()).toHaveLength(24);
  });

  it("signs an allowlisted administrator in with a hashed password and grants admin access", async () => {
    const password = generateAdminPassword();
    await setAdminPassword(database, { email: adminEmail.toUpperCase(), password, adminEmails });
    const stored = await database.account.findFirst({ where: { providerId: credentialProviderId, user: { email: adminEmail } } });
    expect(stored?.password).toBeTruthy();
    expect(stored?.password).not.toContain(password);

    const response = await signIn(adminEmail, password);
    expect(response.status).toBe(200);
    const cookies = response.headers.getSetCookie().join("\n");
    expect(cookies).toMatch(/HttpOnly/i);
    expect(cookies).toMatch(/SameSite=Lax/i);
    await expect(requireAdmin(sessionHeaders(response))).resolves.toMatchObject({ email: adminEmail });
  });

  it("answers a wrong password, an unknown email and a non-administrator the same way", async () => {
    await setAdminPassword(database, { email: adminEmail, password: generateAdminPassword(), adminEmails });
    const student = await createTestStudent(database, `student-${randomUUID()}@example.test`);
    try {
      const responses = [
        await signIn(adminEmail, "wrong-password-123"),
        await signIn("nobody@example.test", "wrong-password-123"),
        await signIn(student.user.email, "wrong-password-123"),
      ];
      const bodies = await Promise.all(responses.map((response) => response.json()));
      for (const response of responses) expect(response.status).toBe(401);
      expect(new Set(bodies.map((body) => JSON.stringify(body))).size).toBe(1);
      for (const response of responses) expect(response.headers.getSetCookie()).toEqual([]);
    } finally {
      await student.cleanup();
    }
  });

  it("gives unusual input the same answer for administrators and everyone else, so the allowlist cannot be probed", async () => {
    await setAdminPassword(database, { email: adminEmail, password: generateAdminPassword(), adminEmails });
    for (const password of ["x".repeat(129), ""]) {
      const forAdmin = await signIn(adminEmail, password);
      const forOther = await signIn("nobody@example.test", password);
      expect(forAdmin.status).toBe(forOther.status);
      expect(await forAdmin.json()).toEqual(await forOther.json());
    }
  });

  it("refuses an old password once the email leaves ADMIN_EMAILS", async () => {
    const password = generateAdminPassword();
    await setAdminPassword(database, { email: adminEmail, password, adminEmails });
    const demoted = createAdminAuth(database, { ...getAdminEnvironment(), ADMIN_EMAILS: ["admin@example.test"] });
    const response = await signIn(adminEmail, password, freshIp(), demoted);
    expect(response.status).toBe(401);
    expect(await database.session.count({ where: { user: { email: adminEmail } } })).toBe(0);
  });

  it("lets no Better Auth path create a password account for a non-administrator", async () => {
    const student = await createTestStudent(database, `student-${randomUUID()}@example.test`);
    try {
      const context = await createAdminAuth(database, getAdminEnvironment()).$context;
      await expect(context.internalAdapter.linkAccount({ userId: student.user.id, providerId: credentialProviderId, accountId: student.user.id, password: "hash" }))
        .rejects.toThrow();
      expect(await database.account.count({ where: { userId: student.user.id, providerId: credentialProviderId } })).toBe(0);
    } finally {
      await student.cleanup();
    }
  });

  it("keeps sign-up and reset-by-email disabled", async () => {
    const auth = createAdminAuth(database, getAdminEnvironment());
    const post = (path: string, body: unknown) => auth.handler(new Request(`${adminTestEnvironment.BETTER_AUTH_URL}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: adminTestEnvironment.BETTER_AUTH_URL, "x-forwarded-for": freshIp() },
      body: JSON.stringify(body),
    }));
    expect((await post("/sign-up/email", { name: "X", email: adminEmail, password: generateAdminPassword() })).ok).toBe(false);
    expect(await database.user.findUnique({ where: { email: adminEmail } })).toBeNull();
    expect((await post("/request-password-reset", { email: adminEmail, redirectTo: "/" })).ok).toBe(false);
  });

  it("limits password attempts to 5 per 5 minutes per client", async () => {
    await setAdminPassword(database, { email: adminEmail, password: generateAdminPassword(), adminEmails });
    const ip = freshIp();
    for (let attempt = 0; attempt < 5; attempt++) expect((await signIn(adminEmail, "wrong-password-123", ip)).status).toBe(401);
    expect((await signIn(adminEmail, "wrong-password-123", ip)).status).toBe(429);
  });

  it("reads the client IP only from the configured header, so a forged X-Forwarded-For cannot dodge the limit", async () => {
    await setAdminPassword(database, { email: adminEmail, password: generateAdminPassword(), adminEmails });
    const proxied = createAdminAuth(database, { ...getAdminEnvironment(), CLIENT_IP_HEADER: "x-real-ip" });
    const realIp = freshIp();
    const attempt = () => proxied.handler(new Request(`${adminTestEnvironment.BETTER_AUTH_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: adminTestEnvironment.BETTER_AUTH_URL, "x-real-ip": realIp, "x-forwarded-for": freshIp() },
      body: JSON.stringify({ email: adminEmail, password: "wrong-password-123" }),
    }));
    for (let request = 0; request < 5; request++) expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(429);
  });

  it("ends every session when a password is reset or revoked", async () => {
    const first = generateAdminPassword();
    await setAdminPassword(database, { email: adminEmail, password: first, adminEmails });
    const session = sessionHeaders(await signIn(adminEmail, first));
    await expect(requireAdmin(session)).resolves.toBeTruthy();

    const second = generateAdminPassword();
    expect((await setAdminPassword(database, { email: adminEmail, password: second, adminEmails })).endedSessions).toBe(1);
    await expect(requireAdmin(session)).rejects.toThrow();
    expect((await signIn(adminEmail, first)).status).toBe(401);

    const again = sessionHeaders(await signIn(adminEmail, second));
    expect(await revokeAdminPassword(database, adminEmail)).toEqual({ removed: true, endedSessions: 1 });
    await expect(requireAdmin(again)).rejects.toThrow();
    expect((await signIn(adminEmail, second)).status).toBe(401);
  });

  it("offers no Google sign-in without Google credentials", () => {
    const auth = createAdminAuth(database, { ...getAdminEnvironment(), GOOGLE_CLIENT_ID: undefined, GOOGLE_CLIENT_SECRET: undefined });
    expect(auth.options.socialProviders).toEqual({});
  });
});
