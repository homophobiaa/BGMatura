import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GET as health } from "@/app/api/health/route";
import { GET as cleanUp } from "@/app/api/maintenance/retention/route";
import { getDatabase } from "@/server/database";

const database = getDatabase();
const secret = "synthetic-cron-secret-0123456789abcdef";
const request = (token?: string) =>
  new Request("http://127.0.0.1:3102/api/maintenance/retention", token ? { headers: { authorization: `Bearer ${token}` } } : {});

afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("health check", () => {
  it("answers 200 while the database answers", async () => {
    const response = await health();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("answers 503 without saying why when it does not", async () => {
    vi.spyOn(database, "$queryRaw").mockRejectedValue(new Error("connect to secret-host as secret-role failed"));
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const response = await health();
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("secret");
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret");
  });
});

describe("scheduled clean-up", () => {
  it("does nothing for anyone but the scheduler", async () => {
    vi.stubEnv("CRON_SECRET", secret);
    const user = await database.user.create({ data: { id: randomUUID(), name: "Тестов ученик", email: `${randomUUID()}@example.test`, emailVerified: true, createdAt: new Date("2020-01-01") } });
    try {
      expect((await cleanUp(request())).status).toBe(401);
      expect((await cleanUp(request("wrong"))).status).toBe(401);
      expect(await database.user.count({ where: { id: user.id } })).toBe(1);

      vi.spyOn(console, "info").mockImplementation(() => undefined);
      const response = await cleanUp(request(secret));
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ inactiveAccounts: expect.any(Number) as number });
      expect(await database.user.count({ where: { id: user.id } })).toBe(0);
    } finally {
      await database.user.deleteMany({ where: { id: user.id } });
    }
  });
});
