import { describe, expect, it } from "vitest";
import { examListHref, readExamListFilters } from "./exam-list-filters";

describe("exam list filters", () => {
  it("read search, status, target year and page from the URL", () => {
    expect(readExamListFilters({ q: " пробна ", status: "PUBLISHED", year: "2027", page: "3" }))
      .toEqual({ query: "пробна", status: "PUBLISHED", targetYear: 2027, page: 3 });
  });

  it("fall back to defaults for missing or invalid values", () => {
    expect(readExamListFilters({})).toEqual({ query: "", status: "all", targetYear: null, page: 1 });
    expect(readExamListFilters({ status: "ARCHIVED", year: "abc", page: "-2" })).toEqual({ query: "", status: "all", targetYear: null, page: 1 });
    expect(readExamListFilters({ year: "1999" }).targetYear).toBeNull();
    expect(readExamListFilters({ q: ["първа", "втора"] }).query).toBe("първа");
  });

  it("build links that keep the other filters", () => {
    const filters = { query: "матура", status: "DRAFT" as const, targetYear: 2027, page: 2 };
    expect(examListHref(filters)).toBe("/admin/exams?q=%D0%BC%D0%B0%D1%82%D1%83%D1%80%D0%B0&status=DRAFT&year=2027&page=2");
    expect(examListHref(filters, { page: 1 })).toBe("/admin/exams?q=%D0%BC%D0%B0%D1%82%D1%83%D1%80%D0%B0&status=DRAFT&year=2027");
    expect(examListHref({ query: "", status: "all", targetYear: null, page: 1 })).toBe("/admin/exams");
  });
});
