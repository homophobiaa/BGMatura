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

export type InitialGroup<Item> = { initial: string; items: Item[] };

/**
 * Groups already sorted entries by the first letter of their label, for an alphabetical index.
 * Labels that start with a bracket or other mark (for example the „[ДЕМО]“ label of demo
 * content) are grouped by their first letter or digit, and anything without one goes under „#“.
 */
export function groupByInitial<Item>(items: readonly Item[], label: (item: Item) => string): InitialGroup<Item>[] {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const initial = label(item).normalize("NFC").match(/[\p{L}\p{N}]/u)?.[0]?.toLocaleUpperCase("bg") ?? "#";
    const group = groups.get(initial);
    if (group) group.push(item);
    else groups.set(initial, [item]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right, "bg"))
    .map(([initial, groupItems]) => ({ initial, items: groupItems }));
}

/** A count split for a hero fact chip: value „3“, label „произведения“. */
export function countFact(count: number, singular: string, plural: string): { value: string; label: string } {
  return { value: count.toLocaleString("bg-BG"), label: count === 1 ? singular : plural };
}
