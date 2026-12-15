"use client";

import Link from "next/link";
import { useState } from "react";

import { ArrowRight, ListChecks, Timer } from "lucide-react";

import { EmptyState } from "@/components/empty-state";
import { heroLinkClass } from "@/components/page-hero";
import { ProgressRing } from "@/components/progress-ring";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import type { HistoryItem } from "@/features/attempts/history-item";

const dateFormat = new Intl.DateTimeFormat("bg-BG", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Sofia" });
const modeLabel = { PRACTICE: "Упражнение", EXAM: "Пробна матура" } as const;

const modeIcon = { PRACTICE: ListChecks, EXAM: Timer } as const;

function Entry({ item }: { item: HistoryItem }) {
  const Icon = modeIcon[item.mode];
  const titleId = `history-${item.id}`;
  return (
    <li className="card-lift flex gap-4 rounded-lg bg-surface-card p-4 md:p-6">
      <span aria-hidden="true" className="icon-badge"><Icon /></span>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-caption text-muted">{modeLabel[item.mode]} · <time dateTime={item.completedAt}>{dateFormat.format(new Date(item.completedAt))}</time></p>
        <h2 id={titleId} className="text-title [overflow-wrap:anywhere]">
          {/* The link covers the whole card, so the card is one target; its name is the title. */}
          <Link href={`/istoriya/${item.id}`} className="underline-offset-4 after:absolute after:inset-0 after:rounded-lg after:content-[''] hover:underline">{item.title}</Link>
        </h2>
        <p>Отговорени: {item.answered} от {item.totalQuestions}</p>
        {item.points ? <p>Точки от автоматично оценяваните въпроси: {item.points.earned} от {item.points.maximum}</p> : null}
        {item.selfReview > 0 ? <p>Писмени задачи за самооценка: {item.selfReview}. Те не се добавят към точките.</p> : null}
      </div>
      {/* Pictures the points written in the card; without automatic points there is no ring. */}
      {item.points && item.points.maximum > 0
        ? <ProgressRing share={item.points.earned / item.points.maximum} arcClassName="duration-dial-arc" className="hidden size-16 sm:block">
          <span aria-hidden="true" className="text-label tabular-nums text-ink">{Math.round((item.points.earned / item.points.maximum) * 100)}%</span>
        </ProgressRing>
        : null}
      <ArrowRight aria-hidden="true" className="card-arrow mt-1 size-5 shrink-0 self-center text-primary" />
    </li>
  );
}

/** The first page comes from the server; "Покажи още" asks for the next one. Failures keep what is already shown. */
export function HistoryList({ initialItems, initialCursor }: { initialItems: HistoryItem[]; initialCursor: string | null }) {
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function more() {
    if (!cursor) return;
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch(`/api/account/attempts?cursor=${encodeURIComponent(cursor)}`, { credentials: "same-origin" });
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

  if (items.length === 0) {
    return (
      <section aria-labelledby="empty" className="space-y-4">
        <h2 id="empty" className="text-title">Още няма запазени резултати</h2>
        <EmptyState illustration="checklist" actions={<>
          <Link href="/testove" className={heroLinkClass}>Започни упражнение</Link>
          <Link href="/uchi" className={heroLinkClass}>Към уроците</Link>
        </>}>
          Когато завършиш упражнение или пробна матура, докато си влязъл, резултатът се появява тук.
        </EmptyState>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <ul className="enter-stagger space-y-4">{items.map((item) => <Entry key={item.id} item={item} />)}</ul>
      {failed ? <Feedback tone="error">Не успяхме да заредим още резултати. Опитай отново.</Feedback> : null}
      {cursor ? <Button type="button" variant="secondary" busy={busy} onClick={() => { void more(); }}>Покажи още</Button> : null}
      <div className="flex flex-wrap gap-3 border-t border-hairline pt-6">
        <Button asChild><Link href="/testove">Започни ново упражнение</Link></Button>
        <Button asChild variant="secondary"><Link href="/uchi">Към уроците</Link></Button>
      </div>
    </div>
  );
}
