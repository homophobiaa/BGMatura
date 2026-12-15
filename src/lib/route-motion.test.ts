import { describe, expect, it } from "vitest";

import { isFocusRoute, pageTransitionKey } from "./route-motion";

describe("isFocusRoute", () => {
  it("covers exam attempts, practice sessions, and every admin page", () => {
    expect(isFocusRoute("/matura/opit/abc")).toBe(true);
    expect(isFocusRoute("/testove/topic-1/attempt-1")).toBe(true);
    expect(isFocusRoute("/admin")).toBe(true);
    expect(isFocusRoute("/admin/vaprosi/nov")).toBe(true);
  });

  it("leaves catalogs, reading pages, exam start pages, and results in the content tiers", () => {
    for (const pathname of ["/", "/uchi", "/testove", "/matura", "/matura/exam-1", "/literatura/pod-igoto", "/rezultati/abc", "/administraciya"]) {
      expect(isFocusRoute(pathname), pathname).toBe(false);
    }
  });
});

describe("pageTransitionKey", () => {
  it("changes with the path, so every navigation to another page animates", () => {
    expect(pageTransitionKey("/literatura")).not.toBe(pageTransitionKey("/literatura/pod-igoto"));
  });

  it("is shared by all admin pages, so moving between editors is instant", () => {
    expect(pageTransitionKey("/admin")).toBe(pageTransitionKey("/admin/avtori/1"));
    expect(pageTransitionKey("/administraciya")).toBe("/administraciya");
  });
});
