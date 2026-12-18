import { describe, expect, it } from "vitest";

import { readEnvironmentValues, setEnvironmentValues } from "./database-use";

describe("db:use environment editing", () => {
  const original = "# Local settings\nDATABASE_URL=postgresql://a:b@127.0.0.1:55432/x\nSITE_URL=http://localhost:3000\n\nSHARED_DATABASE_URL=postgresql://s:t@remote/db?sslmode=require\n";

  it("reads values and ignores comments and blank lines", () => {
    const values = readEnvironmentValues(original);
    expect(values.get("SITE_URL")).toBe("http://localhost:3000");
    expect(values.has("# Local settings")).toBe(false);
    expect(values.size).toBe(3);
  });

  it("replaces existing names in place and appends missing ones, keeping every other line", () => {
    const updated = setEnvironmentValues(original, { DATABASE_URL: "postgresql://new@remote/db", DIRECT_URL: "postgresql://direct@remote/db" });
    expect(updated).toBe(
      "# Local settings\nDATABASE_URL=postgresql://new@remote/db\nSITE_URL=http://localhost:3000\n\n" +
        "SHARED_DATABASE_URL=postgresql://s:t@remote/db?sslmode=require\nDIRECT_URL=postgresql://direct@remote/db\n",
    );
  });

  it("is stable when applied twice and works on Windows line endings", () => {
    const values = { DATABASE_URL: "postgresql://n@h/d", DIRECT_URL: "postgresql://n@h/d" };
    const once = setEnvironmentValues(original.replace(/\n/g, "\r\n"), values);
    expect(setEnvironmentValues(once, values)).toBe(once);
  });
});
