"use client";

import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { maximumQueryLength, parseSearchQuery, type SearchHit } from "../matching";
import { SearchResults, SearchSuggestions } from "./search-results";

const responseSchema = z.object({ hits: z.array(z.object({
  kind: z.enum(["author", "work", "lesson"]), href: z.string(), title: z.string(), subtitle: z.string().nullable(), excerpt: z.string().nullable(),
})) });

/** Long enough that a fast typist sends one request per word, short enough to feel immediate. */
const typingPauseMs = 140;

type Answer = { readonly query: string; readonly hits: readonly SearchHit[] };

/**
 * The search field with its results under it, which change while the visitor types. It is also a plain form that opens
 * /tarsene, so it works without JavaScript and Enter gives an address to share. The last results stay until new ones
 * arrive, so the list never blinks.
 */
export function LiveSearch({ initialText = "", initialHits = [], autoFocus = false }: {
  initialText?: string; initialHits?: readonly SearchHit[]; autoFocus?: boolean;
}) {
  const [text, setText] = useState(initialText);
  const [answer, setAnswer] = useState<Answer | null>(() => {
    const query = parseSearchQuery(initialText);
    return query ? { query, hits: initialHits } : null;
  });
  const [failed, setFailed] = useState(false);
  const answered = useRef(answer?.query ?? null);
  const query = parseSearchQuery(text);

  useEffect(() => {
    if (query === null || query === answered.current) return;
    const request = new AbortController();
    async function ask(wanted: string) {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(wanted)}`, { signal: request.signal });
        if (!response.ok) throw new Error("search failed");
        const { hits } = responseSchema.parse(await response.json());
        answered.current = wanted;
        setAnswer({ query: wanted, hits });
        setFailed(false);
      } catch {
        if (!request.signal.aborted) setFailed(true);
      }
    }
    const pause = setTimeout(() => { void ask(query); }, typingPauseMs);
    return () => { clearTimeout(pause); request.abort(); };
  }, [query]);

  const count = answer?.hits.length ?? 0;
  return <div className="space-y-6">
    <form role="search" action="/tarsene" className="flex gap-3">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">Какво търсиш?</span>
        <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
        <input name="q" type="search" value={text} onChange={(event) => setText(event.target.value)} maxLength={maximumQueryLength} autoFocus={autoFocus}
          autoComplete="off" enterKeyHint="search" placeholder="Автор, творба или урок"
          className="min-h-13 w-full rounded-pill border-2 border-ink bg-canvas pl-12 pr-4 text-body-lg text-ink placeholder:text-muted" />
      </label>
      <Button type="submit" className="max-sm:sr-only max-sm:focus:not-sr-only">Търси</Button>
    </form>
    <p role="status" className="sr-only">{query && answer ? `${count === 1 ? "1 резултат" : `${count} резултата`} за „${answer.query}“` : ""}</p>
    {failed && <Feedback tone="error">Търсенето не успя. Провери връзката и опитай пак.</Feedback>}
    {query === null ? <SearchSuggestions tooShort={text.trim().length > 0} /> : answer ? <SearchResults query={answer.query} hits={answer.hits} /> : !failed && <p className="text-muted">Търсим…</p>}
  </div>;
}
