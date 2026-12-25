import { describe, expect, it } from "vitest";

import { starterExamConfiguration } from "../../../prisma/starter-content/exams";

import { countTasks, formatCheckedOn, formatDuration, formatPoints, sourceName } from "./exam-presentation";

describe("exam presentation", () => {
  it("writes durations in hours and minutes", () => {
    expect(formatDuration(45)).toBe("45 мин");
    expect(formatDuration(60)).toBe("1 ч");
    expect(formatDuration(210)).toBe("3 ч 30 мин");
  });

  it("uses a decimal comma and at most two decimals for points", () => {
    expect(formatPoints(6)).toBe("6");
    expect(formatPoints(2.5)).toBe("2,5");
    expect(formatPoints(1.255)).toBe("1,26");
  });

  it("agrees nouns with their count", () => {
    expect(countTasks(1)).toBe("1 задача");
    expect(countTasks(6)).toBe("6 задачи");
  });

  it("names every source of the starter exams, and tells unknown sources of one site apart", () => {
    const names = starterExamConfiguration.blueprint.sources.map(sourceName);
    expect(names).toEqual(["Матура по БЕЛ от 20 май 2026 г. с отговори (МОН)", "Учебно-изпитна програма за матурата по БЕЛ (МОН)"]);
    expect(sourceName("https://www.mon.bg/nfs/2025/08/dzi-bel-22.08.2025-otgovori.pdf")).toBe("Матура по БЕЛ от 22 август 2025 г. с отговори (МОН)");
    expect(sourceName("https://example.com/files/first.pdf")).toBe("example.com: first.pdf");
    expect(sourceName("https://example.com/")).toBe("example.com");
  });

  it("formats a check date without shifting the day", () => {
    expect(formatCheckedOn("2026-12-15")).toBe("15 декември 2026 г.");
  });
});
