import Link from "next/link";

import { normalizeForSearch, type SearchHit, type SearchKind } from "../matching";

const groups: readonly { kind: SearchKind; heading: string }[] = [
  { kind: "author", heading: "Автори" },
  { kind: "work", heading: "Произведения" },
  { kind: "lesson", heading: "Уроци по български език" },
];

const suggestions = ["Ботев", "Вазов", "Под игото", "пунктуация", "есе"];
const link = "text-primary underline underline-offset-4";

/** What a visitor sees before there is anything to search for. */
export function SearchSuggestions({ tooShort }: { tooShort: boolean }) {
  return <section aria-labelledby="suggestions-heading">
    <h2 id="suggestions-heading" className="font-sans text-label">{tooShort ? "Напиши поне 2 букви" : "Опитай с"}</h2>
    <ul className="flex flex-wrap gap-x-5">{suggestions.map((suggestion) => <li key={suggestion}>
      <Link href={`/tarsene?q=${encodeURIComponent(suggestion)}`} className={`inline-flex min-h-11 items-center text-body-lg ${link}`}>{suggestion}</Link>
    </li>)}</ul>
  </section>;
}

export function SearchResults({ query, hits }: { query: string; hits: readonly SearchHit[] }) {
  if (hits.length === 0) return <section className="max-w-reading">
    <h2 className="text-display-md">Няма резултати за „{query}“</h2>
    <p className="mt-2">Провери правописа, опитай с по-кратка дума или разгледай <Link href="/literatura" className={link}>литературата</Link> и <Link href="/balgarski-ezik" className={link}>уроците по български език</Link>.</p>
  </section>;
  return <div className="space-y-8">{groups.map(({ kind, heading }) => {
    const group = hits.filter((hit) => hit.kind === kind);
    return group.length > 0 && <section key={kind} aria-labelledby={`results-${kind}`}>
      <h2 id={`results-${kind}`} className="font-hand text-note text-pen">{heading}</h2>
      <ul className="search-hits">{group.map((hit) => <li key={hit.href}>
        <Link href={hit.href}>
          <span className="font-serif text-title text-ink"><Highlighted text={hit.title} query={query} /></span>
          {hit.subtitle && <span className="text-caption text-muted">{hit.subtitle}</span>}
          {hit.excerpt && <span className="search-hit-excerpt"><Highlighted text={hit.excerpt} query={query} /></span>}
        </Link>
      </li>)}</ul>
    </section>;
  })}</div>;
}

/** Marks each query word in the text; matching is case-insensitive like the search itself. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const words = normalizeForSearch(query).split(" ").filter((word) => word.length >= 2);
  const lower = text.toLocaleLowerCase("bg");
  const parts: { text: string; marked: boolean }[] = [];
  let position = 0;
  while (position < text.length) {
    let next = -1;
    let length = 0;
    for (const word of words) {
      const index = lower.indexOf(word, position);
      if (index >= 0 && (next < 0 || index < next)) { next = index; length = word.length; }
    }
    if (next < 0) { parts.push({ text: text.slice(position), marked: false }); break; }
    if (next > position) parts.push({ text: text.slice(position, next), marked: false });
    parts.push({ text: text.slice(next, next + length), marked: true });
    position = next + length;
  }
  return <>{parts.map((part, index) => part.marked ? <mark key={index} className="search-mark">{part.text}</mark> : <span key={index}>{part.text}</span>)}</>;
}
