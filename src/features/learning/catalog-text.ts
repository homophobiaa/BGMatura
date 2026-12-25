/**
 * Small text helpers shared by the public learning catalogs (/literatura, /avtori,
 * /balgarski-ezik). They only shape published text for display; they never decide visibility.
 */

/** Collapses whitespace and cuts at a word boundary, so a preview never ends mid-word. */
export function textExcerpt(text: string | null | undefined, maximumLength: number): string | null {
  const collapsed = text?.replace(/\s+/gu, " ").trim() ?? "";
  if (collapsed === "") return null;
  if (collapsed.length <= maximumLength) return collapsed;
  const cut = collapsed.slice(0, maximumLength);
  const lastSpace = cut.lastIndexOf(" ");
  // A single very long word has no boundary to respect; cut it rather than return nothing.
  const wordBoundary = lastSpace > maximumLength / 2 ? cut.slice(0, lastSpace) : cut;
  return `${wordBoundary.replace(/[\s.,;:!?–—-]+$/u, "")}…`;
}

/** Bulgarian count phrase: „1 произведение“, „3 произведения“. */
export function countPhrase(count: number, singular: string, plural: string): string {
  return `${count.toLocaleString("bg-BG")} ${count === 1 ? singular : plural}`;
}

/** A count split for a hero fact chip: value „3“, label „произведения“. */
export function countFact(count: number, singular: string, plural: string): { value: string; label: string } {
  return { value: count.toLocaleString("bg-BG"), label: count === 1 ? singular : plural };
}
