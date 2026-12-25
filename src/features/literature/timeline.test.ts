import { describe, expect, it } from "vitest";

import { groupTimelineByDecade, type TimelineWork } from "./timeline";
import { formatLifespan, literatureYear } from "./years";

function work(title: string, year: number): TimelineWork {
  return { title, slug: title, year, genre: null, scene: "theme-prirodata", author: null };
}

describe("literature timeline", () => {
  it("orders works by year, then title, and groups them by decade", () => {
    const decades = groupTimelineByDecade([work("Б", 1894), work("А", 1894), work("В", 1871), work("Г", 1901)]);
    expect(decades.map(({ label, works }) => [label, works.map(({ title }) => title)])).toEqual([
      ["1870-те", ["В"]], ["1890-те", ["А", "Б"]], ["1900-те", ["Г"]],
    ]);
  });

  it("has nothing to show without reviewed years", () => {
    expect(groupTimelineByDecade([])).toEqual([]);
  });

  it("labels lifespans without guessing missing years", () => {
    expect(formatLifespan(1850, 1921)).toBe("1850–1921");
    expect(formatLifespan(1950, null)).toBe("род. 1950");
    expect(formatLifespan(null, 1900)).toBe("поч. 1900");
    expect(formatLifespan(null, null)).toBeNull();
  });

  it("accepts only whole years in range, and null for not recorded", () => {
    expect(literatureYear.parse(null)).toBeNull();
    expect(literatureYear.parse(undefined)).toBeNull();
    expect(literatureYear.parse(1878)).toBe(1878);
    for (const invalid of [1878.5, 799, 2101, Number.NaN, "1878"]) expect(literatureYear.safeParse(invalid).success).toBe(false);
  });
});
