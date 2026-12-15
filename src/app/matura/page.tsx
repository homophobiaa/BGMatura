import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ClipboardCheck, Hourglass, NotebookPen } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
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
        <Breadcrumbs items={[{ label: "Начало", href: "/" }, { label: "Пробна матура" }]} />
        <header className="max-w-reading space-y-4">
          <p className="text-label text-primary">ДЗИ по БЕЛ · симулация с време</p>
          <h1 className="text-display-xl">Пробна матура</h1>
          <p className="text-body-lg">
            Реши цял вариант при условия, близки до изпита. Без регистрация: опитът се пази в този браузър, а ако влезеш в профила си, остава и в историята ти.
          </p>
        </header>

        <ResumeExamBanner />

        <ol aria-label="Как протича" className="grid gap-4 md:grid-cols-3">
          {steps.map(({ Icon, title, text }, index) => (
            <li key={title} className={`flex gap-4 rounded-lg bg-surface-soft p-4 md:p-6 ${revealOnEnter}`} style={{ transitionDelay: `${index * 80}ms` }}>
              <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-pill bg-canvas text-primary [&_svg]:size-5"><Icon /></span>
              <div className="space-y-1">
                <p className="text-title text-ink"><span className="sr-only">Стъпка {index + 1}: </span>{title}</p>
                <p className="text-caption text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <section aria-labelledby="available-exams" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="available-exams">Налични варианти</h2>
          {catalog && catalog.exams.length > 0 && <p className="text-caption text-muted">{catalog.exams.length === 1 ? "1 вариант" : `${catalog.exams.length} варианта`}{cursor ? " на тази страница" : ""}</p>}
        </div>

        {catalog === null ? (
          <Feedback tone="error">Нещо се обърка и списъкът с матури не се зареди. Опитай отново след малко.</Feedback>
        ) : catalog.exams.length === 0 ? (
          <div className="space-y-4">
            <Feedback>{cursor ? "Няма повече варианти." : "Все още няма публикувани пробни матури. Подготвяме ги внимателно, за да отговарят на изпита."}</Feedback>
            <div className="flex flex-wrap gap-x-6">
              {cursor && <Link href={examCatalogPath} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към първите варианти</Link>}
              <Link href="/testove" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Упражнявай се по теми</Link>
              <Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>
            </div>
          </div>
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

      <aside aria-labelledby="scoring-note" className="grid gap-4 rounded-lg border border-hairline p-4 md:grid-cols-[auto_1fr] md:p-6">
        <h2 id="scoring-note" className="text-title md:w-56">Как се оценява</h2>
        <div className="max-w-reading space-y-3">
          <p>Задачите с избор на отговор и кратък отговор се проверяват автоматично и ти дават точки.</p>
          <p>Писмените задачи (теза, есе, по-дълъг отговор) нямат автоматична оценка. След като предадеш, ще видиш насоки и критерии, по които сам да прецениш текста си. Затова резултатът тук не е официална оценка и не предсказва успех на изпита.</p>
        </div>
      </aside>
    </div>
  );
}
