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
});
