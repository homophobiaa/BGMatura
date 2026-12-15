import { z } from "zod";

/** The range the database also enforces (migration 20261215100000_literature_timeline_years). */
export const earliestLiteratureYear = 800;
export const latestLiteratureYear = 2100;

/** An optional year for the timeline: null means "not recorded", never a guess. */
export const yearMessage = `Enter a whole year between ${earliestLiteratureYear} and ${latestLiteratureYear}.`;
export const literatureYear = z.number({ error: yearMessage }).int({ error: yearMessage })
  .min(earliestLiteratureYear, { error: yearMessage }).max(latestLiteratureYear, { error: yearMessage })
  .nullable().default(null);

/** "1850–1921", "род. 1950" or "1850" style labels for an author's life. */
export function formatLifespan(birthYear: number | null, deathYear: number | null): string | null {
  if (birthYear !== null && deathYear !== null) return `${birthYear}–${deathYear}`;
  if (birthYear !== null) return `род. ${birthYear}`;
  if (deathYear !== null) return `поч. ${deathYear}`;
  return null;
}

/** Turns an editor's text input into a year or null, leaving validation to the shared schema. */
export function yearFromInput(value: string): number | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : Number(trimmed);
}
