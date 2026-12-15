import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ClipboardCheck, Hourglass, NotebookPen, Target } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { PageHero } from "@/components/page-hero";
import { Feedback } from "@/components/ui/feedback";
import { ExamCard } from "@/features/exams/components/exam-card";
import { ResumeExamBanner } from "@/features/exams/components/resume-exam-banner";
import { revealOnEnter } from "@/features/exams/components/reveal";
import { examCatalogPath } from "@/features/exams/exam-paths";
import { listPublicExams } from "@/features/exams/server/catalog";

export const metadata: Metadata = {
  title: "Пробна матура — BG Matura",
  description: "Пробни матури по БЕЛ с време, автоматична проверка на тестовите задачи и насоки за самооценка на писмените.",
};

const steps = [
  { Icon: ClipboardCheck, title: "Избери вариант", text: "Виж времето, задачите и откъде идва форматът, преди да започнеш." },
  { Icon: Hourglass, title: "Решавай с време", text: "Отговорите се запазват автоматично. Можеш да се връщаш към всяка задача." },
  { Icon: NotebookPen, title: "Прегледай резултата", text: "Тестовите задачи се проверяват веднага, а писмените сравняваш с насоки." },
];

type Catalog = Awaited<ReturnType<typeof listPublicExams>>;

export default async function ExamCatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const { sled } = await searchParams;
  const cursor = typeof sled === "string" && /^[0-9a-f-]{36}$/i.test(sled) ? sled : undefined;

  let catalog: Catalog | null = null;
  try {
    catalog = await listPublicExams(cursor);
  } catch (error) {
    console.error("Exam catalog could not be read.", error instanceof Error ? error.name : "unknown");
  }

  return (
    <div className="space-y-12 md:space-y-16">
      <div className="space-y-6">
        <PageHero
          breadcrumbs={<Breadcrumbs items={[{ label: "Начало", href: "/" }, { label: "Пробна матура" }]} />}
          eyebrow="ДЗИ по БЕЛ · симулация с време"
          title="Пробна матура"
          lede={<p>Реши цял вариант при условия, близки до изпита. Без регистрация: опитът се пази в този браузър, а ако влезеш в профила си, остава и в историята ти.</p>}
          illustration="clock"
        />

        <ResumeExamBanner />

        <ol aria-label="Как протича" className="relative grid gap-4 md:grid-cols-3">
          {steps.map(({ Icon, title, text }, index) => (
            <li key={title} className={`relative flex gap-4 overflow-clip rounded-lg border border-hairline bg-canvas p-4 md:p-6 ${revealOnEnter}`} style={{ transitionDelay: `${index * 80}ms` }}>
              <span aria-hidden="true" className="pointer-events-none absolute -right-2 -bottom-6 font-serif text-[6rem] leading-none text-surface-strong">{index + 1}</span>
              <span aria-hidden="true" className="icon-badge relative bg-surface-card"><Icon /></span>
              <div className="relative space-y-1">
                <p className="text-caption text-primary" aria-hidden="true">Стъпка {index + 1}</p>
                <p className="text-title text-ink"><span className="sr-only">Стъпка {index + 1}: </span>{title}</p>
                <p className="text-caption text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <section aria-labelledby="available-exams" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="available-exams" className="section-heading">Налични варианти</h2>
          {catalog && catalog.exams.length > 0 && <p className="text-caption text-muted">{catalog.exams.length === 1 ? "1 вариант" : `${catalog.exams.length} варианта`}{cursor ? " на тази страница" : ""}</p>}
        </div>

        {catalog === null ? (
          <Feedback tone="error">Нещо се обърка и списъкът с матури не се зареди. Опитай отново след малко.</Feedback>
        ) : catalog.exams.length === 0 ? (
          <EmptyState illustration="clock" actions={<>
            {cursor && <Link href={examCatalogPath} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към първите варианти</Link>}
            <Link href="/testove" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Упражнявай се по теми</Link>
            <Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>
          </>}>
            {cursor ? "Няма повече варианти." : "Все още няма публикувани пробни матури. Подготвяме ги внимателно, за да отговарят на изпита."}
          </EmptyState>
        ) : (
          <>
            <ul aria-labelledby="available-exams" className="grid gap-4 lg:grid-cols-2">
              {catalog.exams.map((exam, index) => <ExamCard key={exam.id} exam={exam} index={index} />)}
            </ul>
            {catalog.next && (
              <Link href={`${examCatalogPath}?sled=${encodeURIComponent(catalog.next)}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Още варианти</Link>
            )}
          </>
        )}
      </section>

      <aside aria-labelledby="scoring-note" className="reveal-zoom hero-panel grid gap-4 p-4 md:grid-cols-[auto_1fr] md:p-8">
        <h2 id="scoring-note" className="flex items-center gap-3 text-title md:w-56"><span aria-hidden="true" className="icon-badge"><Target /></span>Как се оценява</h2>
        <div className="max-w-reading space-y-3">
          <p>Задачите с избор на отговор и кратък отговор се проверяват автоматично и ти дават точки.</p>
          <p>Писмените задачи (теза, есе, по-дълъг отговор) нямат автоматична оценка. След като предадеш, ще видиш насоки и критерии, по които сам да прецениш текста си. Затова резултатът тук не е официална оценка и не предсказва успех на изпита.</p>
        </div>
      </aside>
    </div>
  );
}
