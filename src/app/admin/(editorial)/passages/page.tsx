import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { editorialEditPath, editorialPreviewPath, publicationStatusLabels } from "@/features/admin/learning-kind-labels";
import { requireAdminPage } from "@/features/admin/server/page-authorization";
import { listPassages } from "@/features/admin/server/passage-editing";

export const metadata: Metadata = { title: "Текстове — BG Matura", robots: { index: false, follow: false } };

const subjectLabels = { BULGARIAN_LANGUAGE: "Български език", LITERATURE: "Литература" } as const;

function pageHref(query: string, page: number) {
  return `/admin/passages?${new URLSearchParams({ ...(query ? { q: query } : {}), page: String(page) }).toString()}`;
}

export default async function PassageListPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { requestHeaders } = await requireAdminPage();
  const { q, page } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const requestedPage = typeof page === "string" && /^\d{1,6}$/.test(page) ? Number(page) : 1;
  const list = await listPassages({ query, page: requestedPage }, requestHeaders);

  return <section className="space-y-6">
    <Breadcrumbs items={[{ label: "Администрация", href: "/admin" }, { label: "Текстове" }]} />
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1>Текстове</h1>
      <Button asChild><Link href="/admin/passages/new">Нов текст</Link></Button>
    </div>
    <p className="max-w-reading text-muted">Текстове и таблици за четене, които няколко въпроса използват заедно.</p>
    <form method="get" action="/admin/passages" aria-label="Търсене в текстовете" className="flex flex-wrap items-end gap-3 rounded-lg bg-surface-soft p-4 md:p-6">
      <div className="min-w-0 flex-1"><label htmlFor="passage-query" className="mb-2 block text-label">Заглавие</label>
        <Input id="passage-query" type="search" name="q" maxLength={200} defaultValue={query} /></div>
      <Button type="submit"><Search aria-hidden="true" />Търси</Button>
    </form>
    {list.items.length === 0
      ? <Feedback>{query ? "Няма текстове, които отговарят на търсенето." : "Още няма текстове. Създай първия."}</Feedback>
      : <ul aria-label="Текстове" className="space-y-3">
        {list.items.map((item) => <li key={item.id} className="flex flex-wrap items-start justify-between gap-4 rounded-lg bg-surface-card p-4">
          <div className="min-w-0 max-w-reading space-y-1 [overflow-wrap:anywhere]">
            <p>{item.title}</p>
            <p className="text-caption text-muted">
              <span className={item.status === "PUBLISHED" ? "text-success" : "text-pending"}>{publicationStatusLabels[item.status]}</span>
              {" · "}{subjectLabels[item.subject]} · Въпроси: {item.questionCount}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary"><Link href={editorialEditPath("passage", item.id)}>Редактирай</Link></Button>
            <Button asChild variant="secondary"><Link href={editorialPreviewPath("passage", item.id)}>Преглед</Link></Button>
          </div>
        </li>)}
      </ul>}
    {list.pageCount > 1 && <nav aria-label="Страници" className="flex flex-wrap items-center gap-3">
      {list.page > 1 && <Button asChild variant="secondary"><Link href={pageHref(query, list.page - 1)}>Предишна</Link></Button>}
      <span className="text-label">Страница {list.page} от {list.pageCount}</span>
      {list.page < list.pageCount && <Button asChild variant="secondary"><Link href={pageHref(query, list.page + 1)}>Следваща</Link></Button>}
    </nav>}
  </section>;
}
