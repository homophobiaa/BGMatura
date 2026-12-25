import { describe, expect, it } from "vitest";

import { noise, Spring, windAt } from "./wind";

describe("the shared wind", () => {
  it("wanders between calm and gusts and never repeats on a short loop", () => {
    const minute = Array.from({ length: 600 }, (_, index) => windAt(100, index / 10, 1));
    expect(Math.max(...minute) - Math.min(...minute)).toBeGreaterThan(0.3);
    const [first, second] = [minute.slice(0, 200), minute.slice(200, 400)];
    expect(Math.max(...first.map((value, index) => Math.abs(value - (second[index] ?? 0))))).toBeGreaterThan(0.1);
  });

  it("reaches one side before the other", () => {
    expect(windAt(0, 12, 1)).not.toBeCloseTo(windAt(300, 12, 1), 3);
  });

  it("gives the same noise for the same moment, so a still picture and its start agree", () => {
    expect(noise(4.2, 7)).toBe(noise(4.2, 7));
  });
});

describe("a spring", () => {
  it("overshoots a little and settles, also after a long pause between pictures", () => {
    const spring = new Spring(3, 0.2);
    const path = Array.from({ length: 400 }, () => spring.moveTowards(1, 1 / 60));
    expect(Math.max(...path)).toBeGreaterThan(1);
    expect(path.at(-1)).toBeCloseTo(1, 1);
    expect(Math.abs(new Spring(9, 0.2).moveTowards(1, 0.1))).toBeLessThan(3);
  });
});
