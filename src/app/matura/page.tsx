import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { Feedback } from "@/components/ui/feedback";
import { ExamCard } from "@/features/exams/components/exam-card";
import { ResumeExamBanner } from "@/features/exams/components/resume-exam-banner";
import { examCatalogPath } from "@/features/exams/exam-paths";
import { listPublicExams } from "@/features/exams/server/catalog";
import { SceneHead } from "@/features/learning/components/scene-head";

export const metadata: Metadata = {
  title: "Пробна матура",
  description: "Пробни матури по БЕЛ с време, автоматична проверка на тестовите задачи и насоки за самооценка на писмените.",
};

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

  return <div className="study-page space-y-10 md:space-y-14">
    <SceneHead scene="wide-exam" title="Пробна матура" breadcrumbs={<Breadcrumbs items={[{ label: "Начало", href: "/" }, { label: "Пробна матура" }]} />}>
      <p className="mt-3">Избери вариант и решавай за време, както на изпита. Без регистрация.</p>
    </SceneHead>

    <ResumeExamBanner />

    {catalog === null
      ? <Feedback tone="error">Нещо се обърка и списъкът с матури не се зареди. Опитай отново след малко.</Feedback>
      : catalog.exams.length === 0
        ? <EmptyState illustration="clock" actions={<>
          {cursor && <Link href={examCatalogPath} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към първите варианти</Link>}
          <Link href="/testove" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Упражнявай се по теми</Link>
          <Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>
        </>}>
          {cursor ? "Няма повече варианти." : "Все още няма публикувани пробни матури. Подготвяме ги внимателно, за да отговарят на изпита."}
        </EmptyState>
        : <section aria-label="Варианти">
          <ul className="exam-booklets">{catalog.exams.map((exam) => <ExamCard key={exam.id} exam={exam} />)}</ul>
          {catalog.next && <Link href={`${examCatalogPath}?sled=${encodeURIComponent(catalog.next)}`} className="mt-6 inline-flex min-h-11 items-center text-primary underline underline-offset-4">Още варианти</Link>}
        </section>}

    <section aria-labelledby="scoring-note" className="max-w-reading">
      <h2 id="scoring-note" className="text-[2rem]">Как се оценява</h2>
      <p className="mt-3 text-body-lg">Задачите с избор и с кратък отговор се проверяват веднага и носят точки. Писмените сравняваш сам с насоки и критерии, затова резултатът тук не е официална оценка и не предсказва успеха на изпита.</p>
    </section>
  </div>;
}
