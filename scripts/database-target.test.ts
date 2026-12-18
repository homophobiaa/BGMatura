import { describe, expect, it } from "vitest";

import { assertLocalDatabaseUrl, assertTestDatabaseUrl, describeDatabaseTarget, findSharedDatabaseProblems, resolveSessionDatabaseUrl } from "./database-target";

const testConnection = "postgresql://bgmatura_test:example-only@127.0.0.1:55433/bgmatura_test";

describe("integration database target protection", () => {
  it("accepts the dedicated local test target", () => {
    expect(assertTestDatabaseUrl(testConnection)).toBe(testConnection);
  });

  it.each([
    "",
    "not-a-connection",
    testConnection.replace("127.0.0.1", "database.example.com"),
    testConnection.replace("55433", "5432"),
    testConnection.replace("55433", "55432"),
    testConnection.replace("/bgmatura_test", "/bgmatura_dev"),
    testConnection.replace("bgmatura_test:", "production_user:"),
    testConnection + "?options=-csearch_path=production",
    testConnection + "#ignored-fragment",
  ])("rejects unsafe or ambiguous targets without exposing their values", (connection) => {
    expect(() => assertTestDatabaseUrl(connection)).toThrow();
  });
});

describe("database target classification", () => {
  const local = "postgresql://bgmatura_dev:secret-value@127.0.0.1:55432/bgmatura_dev";
  const pooled = "postgresql://owner:secret-value@ep-example-123-pooler.c-1.eu-central-1.aws.neon.tech/neondb?sslmode=verify-full";
  const direct = "postgresql://owner:secret-value@ep-example-123.c-1.eu-central-1.aws.neon.tech/neondb?sslmode=verify-full";

  it("describes local and shared targets without credentials", () => {
    expect(describeDatabaseTarget(local)).toEqual({ kind: "local", host: "127.0.0.1:55432", database: "bgmatura_dev" });
    const shared = describeDatabaseTarget(pooled);
    expect(shared.kind).toBe("shared");
    expect(JSON.stringify(shared)).not.toContain("secret-value");
  });

  it("allows local-only actions locally and refuses them on a shared database", () => {
    expect(assertLocalDatabaseUrl(local, "reset the database").kind).toBe("local");
    expect(() => assertLocalDatabaseUrl(direct, "reset the database")).toThrow(/Refusing to reset the database on ep-example-123/);
    expect(() => assertLocalDatabaseUrl(direct, "reset")).not.toThrow(/secret-value/);
  });

  it("accepts a well-formed pooled and direct pair", () => {
    expect(findSharedDatabaseProblems(pooled, direct)).toEqual([]);
    expect(findSharedDatabaseProblems(pooled.replace("verify-full", "require"), direct.replace("verify-full", "require"))).toEqual([]);
  });

  it.each([
    ["swapped URLs", direct, pooled],
    ["identical URLs", pooled, pooled],
    ["no TLS", pooled.replace("?sslmode=verify-full", ""), direct],
    ["different databases", pooled, direct.replace("/neondb", "/other")],
    ["a local URL", local, direct],
    ["not a URL", "not-a-url", direct],
  ])("reports %s without echoing secrets", (_case, pooledValue, directValue) => {
    const problems = findSharedDatabaseProblems(pooledValue, directValue);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join(" ")).not.toContain("secret-value");
  });
});

describe("session database URL (migrations and dumps)", () => {
  const sharedPooled = "postgresql://owner:x@ep-a-pooler.neon.tech/neondb?sslmode=verify-full";
  const sharedDirect = "postgresql://owner:x@ep-a.neon.tech/neondb?sslmode=verify-full";
  const local = "postgresql://bgmatura_dev:y@127.0.0.1:55432/bgmatura_dev";

  it("uses the direct URL of the same database", () => {
    expect(resolveSessionDatabaseUrl({ DATABASE_URL: sharedPooled, DIRECT_URL: sharedDirect })).toBe(sharedDirect);
  });

  it("never lets a shared DIRECT_URL redirect a command aimed at a local database", () => {
    expect(resolveSessionDatabaseUrl({ DATABASE_URL: local, DIRECT_URL: sharedDirect })).toBe(local);
  });

  it("falls back to DATABASE_URL without a usable DIRECT_URL", () => {
    expect(resolveSessionDatabaseUrl({ DATABASE_URL: local })).toBe(local);
    expect(resolveSessionDatabaseUrl({ DATABASE_URL: local, DIRECT_URL: "nonsense" })).toBe(local);
    expect(resolveSessionDatabaseUrl({})).toBeUndefined();
  });
});
