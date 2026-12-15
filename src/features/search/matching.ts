/**
 * Plain text search over the published catalog. The catalog is small (hundreds of records), so it is read and
 * matched here rather than with SQL `ILIKE`, whose handling of Cyrillic case depends on the database locale.
 */

export const minimumQueryLength = 2;
export const maximumQueryLength = 100;

export type SearchKind = "author" | "work" | "lesson";

export interface SearchDocument {
  readonly kind: SearchKind;
  readonly href: string;
  readonly title: string;
  /** Short context shown under the title, such as the author of a work. */
  readonly subtitle: string | null;
  /** Further searchable text, in order of importance. The first match becomes the excerpt. */
  readonly fields: readonly string[];
}

export interface SearchHit {
  readonly kind: SearchKind;
  readonly href: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly excerpt: string | null;
}

/** Lowercase with Bulgarian rules and fold ё/ѝ, so "Вазов", "вазов" and "ВАЗОВ" match alike. */
export function normalizeForSearch(text: string): string {
  return text.toLocaleLowerCase("bg").replaceAll("ѝ", "и").replaceAll("ё", "е").replace(/\s+/g, " ").trim();
}

/** A usable query, or null when it is too short; longer input is cut to the maximum length. */
export function parseSearchQuery(raw: string | string[] | undefined): string | null {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, maximumQueryLength) ?? "";
  return normalizeForSearch(value).length >= minimumQueryLength ? value : null;
}

const excerptRadius = 70;

function excerptAround(text: string, start: number, length: number): string {
  const from = Math.max(0, start - excerptRadius);
  const to = Math.min(text.length, start + length + excerptRadius);
  return `${from > 0 ? "…" : ""}${text.slice(from, to).trim()}${to < text.length ? "…" : ""}`;
}

/**
 * Rank: title starts with the query (3), title contains it (2), another field contains it (1). Every word of the
 * query must appear somewhere in the document. Ties keep alphabetical order by title.
 */
export function searchDocuments(documents: readonly SearchDocument[], query: string, limit = 30): SearchHit[] {
  const needle = normalizeForSearch(query);
  const words = needle.split(" ");
  const ranked: { hit: SearchHit; score: number }[] = [];

  for (const document of documents) {
    const title = normalizeForSearch(document.title);
    const haystack = normalizeForSearch([document.title, document.subtitle ?? "", ...document.fields].join(" "));
    if (!words.every((word) => haystack.includes(word))) continue;

    let excerpt: string | null = null;
    for (const field of document.fields) {
      // Normalizing keeps lengths for Cyrillic text, so an index in the normalized field fits the original.
      const index = field.toLocaleLowerCase("bg").indexOf(words[0] ?? needle);
      if (index >= 0) {
        excerpt = excerptAround(field, index, needle.length);
        break;
      }
    }
    const score = title.startsWith(needle) ? 3 : title.includes(needle) ? 2 : 1;
    ranked.push({ score, hit: { kind: document.kind, href: document.href, title: document.title, subtitle: document.subtitle, excerpt } });
  }

  return ranked
    .toSorted((first, second) => second.score - first.score || first.hit.title.localeCompare(second.hit.title, "bg"))
    .slice(0, limit)
    .map(({ hit }) => hit);
}
