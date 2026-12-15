import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Feedback } from "@/components/ui/feedback";
import { ExamPreview, type ExamPreviewItem } from "@/features/admin/components/exam-preview";
import { ExamProblemList } from "@/features/admin/components/exam-problem-list";
import { configurationLabel } from "@/features/admin/exam-draft";
import { classificationLabels, formatDuration, formatPoints, verificationLabels } from "@/features/exams/exam-presentation";
import { editorialEditPath, publicationStatusLabels } from "@/features/admin/learning-kind-labels";
import { readExamForPreview } from "@/features/admin/server/exam-editing";
import { requireAdminPage } from "@/features/admin/server/page-authorization";

export const metadata: Metadata = { title: "Преглед на пробна матура — BG Matura", robots: { index: false, follow: false } };

/**
 * Protected preview of the saved exam. It reads through the admin service, renders the
 * student controls without starting an attempt, and sits under /admin, which is
 * `private, no-store` and `noindex` (next.config.ts).
 */
export default async function ExamPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { requestHeaders } = await requireAdminPage();
  const exam = await readExamForPreview(id, requestHeaders);
  if (!exam) notFound();
  const { configuration } = exam;
  const items: ExamPreviewItem[] = exam.questions.map(({ sectionIndex, ...item }) => ({
    ...item, sectionLabel: sectionIndex === null ? null : `Част ${sectionIndex + 1} от ${configuration.sections.length}`,
  }));
  const ready = Object.keys(exam.readiness).length === 0;

  return <article className="space-y-6">
    <Breadcrumbs items={[{ label: "Пробни матури", href: "/admin/exams" }, { label: "Редакция", href: editorialEditPath("exam", id) }, { label: "Преглед" }]} />
    <h1>Преглед на пробна матура</h1>
    <Feedback tone="warning">
      Редакторски преглед · {publicationStatusLabels[exam.status]}. Това не е истински опит: отговорите не се запазват,
      не се оценяват и не се появяват в резултатите на ученици.
    </Feedback>
    {!ready && <div className="space-y-2 rounded-lg border border-hairline p-4">
      <p className="text-label text-warning">Тази версия още не може да бъде публикувана:</p>
      <ExamProblemList problems={exam.readiness} />
    </div>}

    <section aria-labelledby="exam-intro" className="space-y-4 rounded-lg bg-surface-soft p-4 md:p-6">
      <p className="text-label text-primary">Както я вижда ученикът</p>
      <h2 id="exam-intro">{exam.title || "Без заглавие"}</h2>
      {exam.description && <p className="max-w-reading whitespace-pre-wrap">{exam.description}</p>}
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Вид", classificationLabels[exam.classification].label],
          ["Сесия", configurationLabel(configuration)],
          ["Въпроси", String(exam.questions.length)],
          ["Времетраене", formatDuration(configuration.durationMinutes)],
          ["Автоматично оценявани точки", formatPoints(exam.objectiveMaximumPoints)],
        ].map(([term, value]) => <div key={term} className="rounded-md bg-canvas p-3">
          <dt className="text-caption text-muted">{term}</dt>
          <dd className="text-label text-ink">{value}</dd>
        </div>)}
      </dl>
      <p className="text-caption text-muted">
        {verificationLabels[configuration.verification].label}
        {exam.writtenCount > 0 && ` · Писмени задачи: ${exam.writtenCount}, без автоматичен резултат`}
        {exam.attribution && ` · Източник: ${exam.attribution}`}
      </p>
      <p className="max-w-reading text-caption text-muted">{classificationLabels[exam.classification].description} {verificationLabels[configuration.verification].description}</p>
    </section>

    <ExamPreview items={items} durationMinutes={configuration.durationMinutes} />
  </article>;
}
