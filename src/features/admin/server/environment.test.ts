import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { AdminConfigurationError, getAdminEnvironment, hasAdminConfiguration, isGoogleSignInConfigured } from "./environment";

const base = { BETTER_AUTH_SECRET: "x".repeat(32), BETTER_AUTH_URL: "http://localhost:3000", ADMIN_EMAILS: "Editor@Example.test" };

describe("admin environment", () => {
  it("works without Google, treating empty Google values as not set", () => {
    expect(hasAdminConfiguration(base)).toBe(true);
    const parsed = getAdminEnvironment({ ...base, GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "  " });
    expect(parsed.GOOGLE_CLIENT_ID).toBeUndefined();
    expect(isGoogleSignInConfigured(parsed)).toBe(false);
    expect(parsed.ADMIN_EMAILS).toEqual(["editor@example.test"]);
  });

  it("enables Google only when both credentials are set", () => {
    expect(isGoogleSignInConfigured({ GOOGLE_CLIENT_ID: "id" })).toBe(false);
    expect(isGoogleSignInConfigured({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" })).toBe(true);
  });

  it("reads the client IP header and trusted proxies, defaulting to x-forwarded-for", () => {
    expect(getAdminEnvironment(base).CLIENT_IP_HEADER).toBe("x-forwarded-for");
    expect(getAdminEnvironment({ ...base, CLIENT_IP_HEADER: "" }).CLIENT_IP_HEADER).toBe("x-forwarded-for");
    const parsed = getAdminEnvironment({ ...base, CLIENT_IP_HEADER: "X-Real-IP", TRUSTED_PROXIES: "10.0.0.0/8, 192.168.1.1" });
    expect(parsed.CLIENT_IP_HEADER).toBe("x-real-ip");
    expect(parsed.TRUSTED_PROXIES).toEqual(["10.0.0.0/8", "192.168.1.1"]);
    expect(() => getAdminEnvironment({ ...base, CLIENT_IP_HEADER: "bad header: x" })).toThrow(AdminConfigurationError);
  });

  it("still requires the secret, an allowed origin and at least one admin email", () => {
    expect(hasAdminConfiguration({ ...base, ADMIN_EMAILS: "" })).toBe(false);
    expect(() => getAdminEnvironment({ ...base, BETTER_AUTH_SECRET: "short" })).toThrow(AdminConfigurationError);
    expect(() => getAdminEnvironment({ ...base, BETTER_AUTH_URL: "http://example.com" })).toThrow(AdminConfigurationError);
  });
});
