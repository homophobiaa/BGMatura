import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Plus, Search, TriangleAlert } from "lucide-react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { Input, inputClassName } from "@/components/ui/input";
import { ExamProblemList } from "@/features/admin/components/exam-problem-list";
import { ExamPublicationControl } from "@/features/admin/components/exam-publication-control";
import { configurationLabel } from "@/features/admin/exam-draft";
import { classificationLabels, verificationLabels } from "@/features/exams/exam-presentation";
import { examListHref, readExamListFilters } from "@/features/admin/exam-list-filters";
import { editorialEditPath, editorialPreviewPath, publicationStatusLabels } from "@/features/admin/learning-kind-labels";
import { listExams } from "@/features/admin/server/exam-editing";
import { requireAdminPage } from "@/features/admin/server/page-authorization";

export const metadata: Metadata = { title: "Пробни матури — BG Matura", robots: { index: false, follow: false } };

const dateFormat = new Intl.DateTimeFormat("bg-BG", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Sofia" });

export default async function ExamListPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { requestHeaders } = await requireAdminPage();
  const filters = readExamListFilters(await searchParams);
  const list = await listExams(filters, requestHeaders);
  const filtered = Boolean(filters.query) || filters.status !== "all" || filters.targetYear !== null;
  const current = { ...filters, page: list.page };

  return <section className="space-y-6">
    <Breadcrumbs items={[{ label: "Администрация", href: "/admin" }, { label: "Пробни матури" }]} />
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <h1>Пробни матури</h1>
        <p className="max-w-reading text-muted">Подредени въпроси от банката с точки по разпределение. Учениците виждат само публикуваните.</p>
      </div>
      <Button asChild><Link href="/admin/exams/new"><Plus aria-hidden="true" />Нова пробна матура</Link></Button>
    </div>

    <form method="get" action="/admin/exams" aria-label="Търсене в пробните матури" className="rounded-lg bg-surface-soft p-4 md:p-6">
      <div className="grid items-end gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div><label htmlFor="exam-query" className="mb-2 block text-label">Заглавие</label>
          <Input id="exam-query" type="search" name="q" maxLength={200} defaultValue={filters.query} /></div>
        <div><label htmlFor="exam-year" className="mb-2 block text-label">Година</label>
          <select id="exam-year" name="year" defaultValue={filters.targetYear ?? ""} className={inputClassName}>
            <option value="">Всички години</option>
            {list.targetYears.map((year) => <option key={year} value={year}>{year}</option>)}
          </select></div>
        <div><label htmlFor="exam-status" className="mb-2 block text-label">Състояние</label>
          <select id="exam-status" name="status" defaultValue={filters.status} className={inputClassName}>
            <option value="all">Всички</option><option value="DRAFT">Чернови</option><option value="PUBLISHED">Публикувани</option>
          </select></div>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="submit"><Search aria-hidden="true" />Търси</Button>
        {filtered && <Button asChild variant="secondary"><Link href="/admin/exams">Изчисти филтрите</Link></Button>}
      </div>
    </form>

    {list.items.length === 0
      ? <Feedback>{filtered ? "Няма намерени резултати" : "Още няма пробни матури. Създай първата."}</Feedback>
      : <>
        <p className="text-caption text-muted" aria-live="polite">Намерени: {list.total}</p>
        <ul aria-label="Пробни матури" className="space-y-4">
          {list.items.map((item) => {
            const ready = Object.keys(item.readiness).length === 0;
            const published = item.status === "PUBLISHED";
            return <li key={item.id} className="grid gap-4 rounded-lg bg-surface-card p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0 space-y-2 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center rounded-pill bg-canvas px-3 py-1 text-label ${published ? "text-success" : "text-pending"}`}>
                    {publicationStatusLabels[item.status]}
                  </span>
                  <span className="text-caption text-muted">{classificationLabels[item.classification].label}</span>
                </div>
                <h2 className="text-title font-sans">{item.title || "Без заглавие"}</h2>
                <p className="text-caption text-muted">
                  {configurationLabel(item.configuration)} · {verificationLabels[item.configuration.verification].label}
                  {" · "}Въпроси: {item.questionCount}{item.blueprintTaskCount === null ? "" : ` от ${item.blueprintTaskCount}`}
                  {" · "}Променена: <time dateTime={item.updatedAt}>{dateFormat.format(new Date(item.updatedAt))}</time>
                </p>
                {ready
                  ? <p className="flex items-center gap-2 text-caption text-success"><CircleCheck aria-hidden="true" className="size-4" />{published ? "Отговаря на изискванията." : "Готова за публикуване."}</p>
                  : <details className="text-caption">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-warning">
                      <TriangleAlert aria-hidden="true" className="size-4" />
                      {published ? "Вече не отговаря на изискванията" : "Не е готова за публикуване"} ({Object.keys(item.readiness).length})
                    </summary>
                    <div className="mt-2 rounded-md bg-canvas p-3"><ExamProblemList problems={item.readiness} /></div>
                  </details>}
              </div>
              <div className="space-y-3 lg:w-72">
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="secondary"><Link href={editorialEditPath("exam", item.id)} aria-label={`Редактирай „${item.title}“`}>Редактирай</Link></Button>
                  <Button asChild variant="secondary"><Link href={editorialPreviewPath("exam", item.id)} aria-label={`Преглед на „${item.title}“`}>Преглед</Link></Button>
                </div>
                <ExamPublicationControl id={item.id} title={item.title} status={item.status} />
              </div>
            </li>;
          })}
        </ul>
        {list.pageCount > 1 && <nav aria-label="Страници" className="flex flex-wrap items-center gap-3">
          {list.page > 1 && <Button asChild variant="secondary"><Link href={examListHref(current, { page: list.page - 1 })}>Предишна</Link></Button>}
          <span className="text-label">Страница {list.page} от {list.pageCount}</span>
          {list.page < list.pageCount && <Button asChild variant="secondary"><Link href={examListHref(current, { page: list.page + 1 })}>Следваща</Link></Button>}
        </nav>}
      </>}
  </section>;
}
