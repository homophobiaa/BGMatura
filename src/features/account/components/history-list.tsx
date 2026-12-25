"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import type { HistoryItem } from "@/features/attempts/history-item";
import { formatScore } from "@/features/results/outcome";

const inSofia = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("bg-BG", { ...options, timeZone: "Europe/Sofia" });
const monthFormat = inSofia({ month: "long", year: "numeric" });
const dayFormat = inSofia({ day: "numeric" });
const weekdayFormat = inSofia({ weekday: "short" });
const timeFormat = inSofia({ timeStyle: "short" });

/** The results keep their order; a new month starts a new heading. */
function byMonth(items: readonly HistoryItem[]): { month: string; items: HistoryItem[] }[] {
  const months: { month: string; items: HistoryItem[] }[] = [];
  for (const item of items) {
    const month = monthFormat.format(new Date(item.completedAt));
    const current = months.at(-1);
    if (current?.month === month) current.items.push(item);
    else months.push({ month, items: [item] });
  }
  return months;
}

function Entry({ item }: { item: HistoryItem }) {
  const completed = new Date(item.completedAt);
  return <li className="history-entry">
    <time dateTime={item.completedAt} className="text-center leading-none">
      <span className="block font-serif text-display-md font-bold text-ink">{dayFormat.format(completed)}</span>
      <span className="text-caption text-muted">{weekdayFormat.format(completed)}</span>
    </time>
    <div className="min-w-0">
      <h3 className="font-serif text-title [overflow-wrap:anywhere]"><Link href={`/istoriya/${item.id}`}>{item.title}</Link></h3>
      <p className="text-caption text-muted">
        {item.mode === "EXAM" ? "Пробна матура" : "Упражнение"}, {timeFormat.format(completed)}
        {item.answered < item.totalQuestions && <> · без отговор: {item.totalQuestions - item.answered}</>}
        {item.selfReview > 0 && <> · за самооценка: {item.selfReview}</>}
      </p>
    </div>
    {item.points && <>
      <p className="whitespace-nowrap font-serif text-title text-ink"><span className="sr-only">Точки: </span>{formatScore(item.points.earned)}<span className="text-muted"><span className="sr-only"> от </span><span aria-hidden="true"> / </span>{formatScore(item.points.maximum)}</span></p>
      <span aria-hidden="true" className="history-share" style={{ "--share": item.points.earned / item.points.maximum } as CSSProperties} />
    </>}
  </li>;
}

export function EmptyHistory() {
  return <section aria-labelledby="empty" className="space-y-4">
    <h2 id="empty" className="text-title">Още няма запазени резултати</h2>
    <EmptyState illustration="checklist" actions={<>
      <Link href="/testove" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Започни упражнение</Link>
      <Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към уроците</Link>
    </>}>
      Когато завършиш упражнение или пробна матура, докато си влязъл, резултатът се появява тук.
    </EmptyState>
  </section>;
}

/** The first page comes from the server; "Покажи още" asks for the next one. Failures keep what is already shown. */
export function HistoryList({ mode, initialItems, initialCursor }: { mode: HistoryItem["mode"] | undefined; initialItems: HistoryItem[]; initialCursor: string | null }) {
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function more() {
    if (!cursor) return;
    setBusy(true);
    setFailed(false);
    try {
      const query = new URLSearchParams({ cursor, ...(mode ? { mode } : {}) });
      const response = await fetch(`/api/account/attempts?${query}`, { credentials: "same-origin" });
      if (!response.ok) throw new Error("failed");
      const page = (await response.json()) as { items: HistoryItem[]; nextCursor: string | null };
      setItems((current) => [...current, ...page.items]);
      setCursor(page.nextCursor);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-10">
    {byMonth(items).map(({ month, items: entries }) => <section key={month} aria-label={month}>
      <h2 className="history-month font-sans text-body-lg font-bold">{month}</h2>
      <ol>{entries.map((item) => <Entry key={item.id} item={item} />)}</ol>
    </section>)}
    {failed && <Feedback tone="error">Не успяхме да заредим още резултати. Опитай отново.</Feedback>}
    <div className="flex flex-wrap gap-3">
      {cursor && <Button type="button" variant="secondary" busy={busy} onClick={() => { void more(); }}>Покажи още</Button>}
      <Button asChild><Link href="/testove">Започни ново упражнение</Link></Button>
    </div>
  </div>;
}
