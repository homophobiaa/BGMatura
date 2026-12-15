import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { isLoopbackRequest, localEditorEmail } = await import("./local-sign-in");

const configured = {
  NODE_ENV: "development", LOCAL_EDITOR_SIGN_IN: "1", LOCAL_EDITOR_EMAIL: "Editor@BGMatura.local",
  BETTER_AUTH_SECRET: "x".repeat(32), BETTER_AUTH_URL: "http://localhost:3000",
  GOOGLE_CLIENT_ID: "local", GOOGLE_CLIENT_SECRET: "local", ADMIN_EMAILS: "editor@bgmatura.local",
};

describe("local editor sign-in", () => {
  it("is enabled only in development, with the flag, for an allowlisted email", () => {
    expect(localEditorEmail(configured)).toBe("editor@bgmatura.local");
    expect(localEditorEmail({ ...configured, NODE_ENV: "production" })).toBeNull();
    expect(localEditorEmail({ ...configured, NODE_ENV: "test" })).toBeNull();
    expect(localEditorEmail({ ...configured, LOCAL_EDITOR_SIGN_IN: undefined })).toBeNull();
    expect(localEditorEmail({ ...configured, LOCAL_EDITOR_SIGN_IN: "true" })).toBeNull();
    expect(localEditorEmail({ ...configured, LOCAL_EDITOR_EMAIL: "" })).toBeNull();
    expect(localEditorEmail({ ...configured, ADMIN_EMAILS: "someone@else.test" })).toBeNull();
    expect(localEditorEmail({ ...configured, GOOGLE_CLIENT_ID: undefined })).toBeNull();
  });

  it("answers only on loopback hosts", () => {
    expect(isLoopbackRequest(new URL("http://localhost:3000/api/dev/editor-sign-in"))).toBe(true);
    expect(isLoopbackRequest(new URL("http://127.0.0.1:3000/"))).toBe(true);
    expect(isLoopbackRequest(new URL("http://[::1]:3000/"))).toBe(true);
    expect(isLoopbackRequest(new URL("https://bgmatura.example/"))).toBe(false);
    expect(isLoopbackRequest(new URL("http://localhost.example.com/"))).toBe(false);
  });
});
