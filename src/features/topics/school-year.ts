/** The themes of the literature programme by school year, in the order of the programme. */
export const literatureThemesByYear = {
  11: ["rodnoto-i-chuzhdoto", "minaloto-i-pametta", "obshtestvoto-i-vlastta", "zhivotat-i-smartta", "prirodata"],
  12: ["lyubovta", "vyarata-i-nadezhdata", "trudat-i-tvorchestvoto", "izborat-i-razdvoenieto"],
} as const;

export type SchoolYear = keyof typeof literatureThemesByYear;

/** Null for a topic outside the literature programme. */
export function schoolYearOf(topicSlug: string): SchoolYear | null {
  const isIn = (year: SchoolYear) => (literatureThemesByYear[year] as readonly string[]).includes(topicSlug);
  if (isIn(11)) return 11;
  return isIn(12) ? 12 : null;
}
