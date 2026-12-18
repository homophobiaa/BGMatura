import { describe, expect, it } from "vitest";
import { libpqEnvironment } from "./postgres-connection";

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
