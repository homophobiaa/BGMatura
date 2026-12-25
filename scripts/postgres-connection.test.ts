import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { libpqEnvironment, withReadableRootCertificates } from "./postgres-connection";

describe("libpqEnvironment", () => {
  it("splits a URL into libpq variables, decoding credentials", () => {
    expect(libpqEnvironment("postgresql://app%40x:p%2Fss@db.example.com:6543/main?sslmode=require")).toEqual({
      PGHOST: "db.example.com", PGPORT: "6543", PGUSER: "app@x", PGPASSWORD: "p/ss", PGDATABASE: "main", PGSSLMODE: "require",
    });
  });
  it("defaults the port and rejects other schemes", () => {
    expect(libpqEnvironment("postgres://u:p@localhost/db").PGPORT).toBe("5432");
    expect(() => libpqEnvironment("mysql://u:p@localhost/db")).toThrow();
  });
  it("verifies certificates against the system roots for verify-full and passes channel binding", () => {
    const environment = libpqEnvironment("postgresql://u:p@ep-x.neon.tech/db?sslmode=verify-full&channel_binding=require");
    expect(environment.PGSSLMODE).toBe("verify-full");
    expect(environment.PGSSLROOTCERT).toBe("system");
    expect(environment.PGCHANNELBINDING).toBe("require");
    expect(libpqEnvironment("postgresql://u:p@db/db?sslmode=verify-full&sslrootcert=/etc/ca.pem").PGSSLROOTCERT).toBe("/etc/ca.pem");
    expect(libpqEnvironment("postgresql://u:p@db/db?sslmode=require").PGSSLROOTCERT).toBeUndefined();
  });
});

describe("withReadableRootCertificates", () => {
  const verified = { PGSSLMODE: "verify-full", PGSSLROOTCERT: "system" };
  it("gives Windows a file of trusted roots and keeps full checking", () => {
    const folder = mkdtempSync(join(tmpdir(), "roots-"));
    try {
      const environment = withReadableRootCertificates(verified, folder, "win32");
      expect(environment.PGSSLMODE).toBe("verify-full");
      expect(readFileSync(environment.PGSSLROOTCERT ?? "", "utf8")).toContain("BEGIN CERTIFICATE");
    } finally {
      rmSync(folder, { recursive: true });
    }
  });
  it("changes nothing on other systems, for a chosen certificate file, or without TLS", () => {
    expect(withReadableRootCertificates(verified, "unused", "linux")).toEqual(verified);
    const chosen = { ...verified, PGSSLROOTCERT: "C:/ca.pem" };
    expect(withReadableRootCertificates(chosen, "unused", "win32")).toEqual(chosen);
    expect(withReadableRootCertificates({ PGHOST: "127.0.0.1" }, "unused", "win32")).toEqual({ PGHOST: "127.0.0.1" });
  });
});
