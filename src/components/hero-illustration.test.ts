import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";
import { motionClasses } from "./hero-illustration";

describe("motionClasses", () => {
  it("keeps stroke-draw beside stroke-draw-quick", () => {
    expect(motionClasses(true, true)).toEqual(["hero-illustration", "stroke-draw", "stroke-draw-quick", "hero-ambient"]);
    expect(motionClasses(false, false)).toEqual(["hero-illustration", "stroke-draw"]);
  });

  it("documents why they stay out of cn: tailwind-merge drops one of the two", () => {
    expect(cn("stroke-draw", "stroke-draw-quick")).toBe("stroke-draw-quick");
  });
});
