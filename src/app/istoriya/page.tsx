import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Feedback } from "@/components/ui/feedback";
import { EmptyHistory, HistoryList } from "@/features/account/components/history-list";
import { getSignedInUser } from "@/features/admin/server/authorization";
import { hasAdminConfiguration } from "@/features/admin/server/environment";
import type { HistoryItem } from "@/features/attempts/history-item";
import { countStudentHistory, listStudentHistory } from "@/features/attempts/server/history";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Моята история", robots: { index: false, follow: false } };

const views = [
  { value: undefined, mode: undefined, label: "Всички" },
  { value: "uprazhneniya", mode: "PRACTICE", label: "Упражнения" },
  { value: "maturi", mode: "EXAM", label: "Пробни матури" },
] as const;

export default async function HistoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = hasAdminConfiguration() ? await getSignedInUser(new Headers(await headers())).catch(() => null) : null;
  if (user === null) redirect("/vhod?next=/istoriya");
  const { vid } = await searchParams;
  const view = views.find(({ value }) => value !== undefined && value === vid) ?? views[0];
  const [page, counts] = await Promise.all([listStudentHistory(user.id, { mode: view.mode }), countStudentHistory(user.id)]).catch(() => [null, null] as const);

  return <article className="mx-auto max-w-[56rem] space-y-8">
    <header className="space-y-2">
      <h1>Моята история</h1>
      {counts && counts.PRACTICE + counts.EXAM > 0 && <p className="font-hand text-note text-pen">{summaryOf(counts)}</p>}
    </header>
    {page === null || counts === null ? <Feedback tone="error">Не успяхме да заредим историята ти. Презареди страницата след малко.</Feedback>
      : counts.PRACTICE + counts.EXAM === 0 ? <EmptyHistory />
        : <>
          {counts.PRACTICE > 0 && counts.EXAM > 0 && <nav aria-label="Покажи резултатите" className="flex flex-wrap gap-2">
            {views.map(({ value, label }) => <Link key={label} href={value ? `/istoriya?vid=${value}` : "/istoriya"} aria-current={view.value === value ? "page" : undefined} scroll={false}
              className={cn("inline-flex min-h-11 items-center rounded-pill border px-4 text-label text-ink", view.value === value ? "border-primary bg-surface-strong" : "border-border-control bg-canvas hover:bg-surface-soft")}>{label}</Link>)}
          </nav>}
          {/* Keyed by the view: its own pages are loaded from the top. */}
          <HistoryList key={view.label} mode={view.mode} initialItems={page.items} initialCursor={page.nextCursor} />
        </>}
  </article>;
}

function summaryOf({ PRACTICE, EXAM }: Record<HistoryItem["mode"], number>): string {
  return [
    PRACTICE > 0 && `${PRACTICE} ${PRACTICE === 1 ? "упражнение" : "упражнения"}`,
    EXAM > 0 && `${EXAM} ${EXAM === 1 ? "пробна матура" : "пробни матури"}`,
  ].filter(Boolean).join(" и ");
}
