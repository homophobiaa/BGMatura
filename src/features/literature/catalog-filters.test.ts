import { expect, it } from "vitest";
import { catalogAddress, noCatalogFilters, readCatalogFilters } from "./catalog-filters";

it("bounds public filters and rejects ambiguous repeated values", () => {
  expect(readCatalogFilters({ q: "  ЙОВКОВ  ", author: ["one", "two"], genre: "Роман", topic: " prirodata ", class: "12" }))
    .toEqual({ query: "ЙОВКОВ", author: "", genre: "Роман", topic: "prirodata", schoolYear: 12 });
  expect(readCatalogFilters({ q: "x".repeat(201) }).query).toHaveLength(200);
  expect(readCatalogFilters({ class: "10" }).schoolYear).toBeNull();
  expect(readCatalogFilters({})).toEqual(noCatalogFilters);
});

it("writes an address that reads back as the same selection", () => {
  expect(catalogAddress(noCatalogFilters)).toBe("/literatura");
  const filters = { query: "Под & над", author: "ivan-vazov", genre: "роман", topic: "prirodata", schoolYear: 11 } as const;
  const address = new URL(catalogAddress(filters), "https://example.test");
  expect(readCatalogFilters(Object.fromEntries(address.searchParams))).toEqual(filters);
});
