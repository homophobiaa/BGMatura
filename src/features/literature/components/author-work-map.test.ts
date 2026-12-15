import { describe, expect, it } from "vitest";

import { connectionPath, workColumnHeight, workNodeCentre } from "./author-work-map";

describe("author–work map geometry", () => {
  it("centres each curve on its fixed-height work node and starts at the author's middle", () => {
    expect(workColumnHeight(0)).toBe(0);
    expect(workColumnHeight(1)).toBe(56);
    expect(workColumnHeight(3)).toBe(184);
    expect(workNodeCentre(0)).toBe(28);
    expect(workNodeCentre(2)).toBe(156);
    expect(connectionPath(0, 1)).toBe("M0 28 C50 28 50 28 100 28");
    expect(connectionPath(2, 3)).toBe("M0 92 C50 92 50 156 100 156");
  });
});
