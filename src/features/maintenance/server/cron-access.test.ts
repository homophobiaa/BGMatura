import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { isScheduledRequest } from "./cron-access";

const secret = "synthetic-cron-secret-0123456789abcdef";
const withToken = (value?: string) => new Headers(value === undefined ? {} : { authorization: value });

describe("scheduled requests", () => {
  it("accepts only the exact bearer secret", () => {
    const environment = { CRON_SECRET: secret };
    expect(isScheduledRequest(withToken(`Bearer ${secret}`), environment)).toBe(true);
    for (const value of [undefined, "", "Bearer ", secret, `Bearer ${secret}x`, `bearer ${secret}`]) {
      expect(isScheduledRequest(withToken(value), environment), String(value)).toBe(false);
    }
  });

  it("lets nobody in when the secret is missing or short", () => {
    expect(isScheduledRequest(withToken("Bearer undefined"), {})).toBe(false);
    expect(isScheduledRequest(withToken("Bearer "), { CRON_SECRET: "" })).toBe(false);
    expect(isScheduledRequest(withToken("Bearer short"), { CRON_SECRET: "short" })).toBe(false);
  });
});
