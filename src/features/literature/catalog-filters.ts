import type { SchoolYear } from "@/features/topics/school-year";

export type CatalogFilters = { query: string; author: string; genre: string; topic: string; schoolYear: SchoolYear | null };

export const noCatalogFilters: CatalogFilters = { query: "", author: "", genre: "", topic: "", schoolYear: null };

type SearchParameters = Record<string, string | string[] | undefined>;

/** Repeated or oversized query parameters never reach the database unchecked. */
export function readCatalogFilters(parameters: SearchParameters): CatalogFilters {
  function value(name: string, maximum: number) {
    const input = parameters[name];
    return typeof input === "string" ? input.trim().normalize("NFC").slice(0, maximum) : "";
  }
  const schoolYears: Record<string, SchoolYear> = { "11": 11, "12": 12 };
  return {
    query: value("q", 200), author: value("author", 200), genre: value("genre", 200), topic: value("topic", 200),
    schoolYear: schoolYears[value("class", 2)] ?? null,
  };
}

/** The address of a selection, so that it can be shared. The names are the ones the form sends without JavaScript. */
export function catalogAddress(filters: CatalogFilters): string {
  const parameters = new URLSearchParams();
  if (filters.query.trim()) parameters.set("q", filters.query.trim());
  if (filters.schoolYear) parameters.set("class", String(filters.schoolYear));
  if (filters.topic) parameters.set("topic", filters.topic);
  if (filters.author) parameters.set("author", filters.author);
  if (filters.genre) parameters.set("genre", filters.genre);
  return parameters.size > 0 ? `/literatura?${parameters.toString()}` : "/literatura";
}
