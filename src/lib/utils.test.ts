import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("keeps a type-scale size next to a text colour", () => {
    expect(cn("text-display-md text-ink")).toBe("text-display-md text-ink");
    expect(cn("text-caption", "text-muted")).toBe("text-caption text-muted");
  });

  it("still lets a later size or colour win over an earlier one", () => {
    expect(cn("text-body", "text-caption")).toBe("text-caption");
    expect(cn("text-ink", "text-muted")).toBe("text-muted");
  });
});
