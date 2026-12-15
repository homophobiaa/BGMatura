import { expect, test } from "@playwright/test";

const expected = {
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

test("public pages, the exam API and admin send the security headers", async ({ request }) => {
  for (const path of ["/", "/matura", "/admin/sign-in", "/api/account/me"]) {
    const response = await request.get(path);
    const headers = response.headers();
    for (const [name, value] of Object.entries(expected)) expect(headers[name], `${name} on ${path}`).toBe(value);
    expect(headers["permissions-policy"], path).toContain("camera=()");
    expect(headers["strict-transport-security"], path).toContain("max-age=");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});
