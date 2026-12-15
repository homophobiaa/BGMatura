import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { BookOpen, ListChecks } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { Feedback } from "@/components/ui/feedback";
import { countPhrase } from "@/features/learning/catalog-text";
import { CatalogIntro } from "@/features/learning/components/catalog-intro";
import { StartPracticeButton } from "@/features/practice/components/start-practice-button";
import { listPracticeTopics, practiceSessionSize, type PracticeTopic } from "@/features/practice/server/practice-topics";

export const metadata: Metadata = {
  title: "Тестове по теми — BG Matura",
  description: "Упражнения по теми с обяснения към отговорите. Без регистрация.",
  alternates: { canonical: "/testove" },
};

const subjects = [
  { subject: "LITERATURE", title: "Литература" },
  { subject: "BULGARIAN_LANGUAGE", title: "Български език" },
] as const;

const steps = [
  { title: "Избери тема", text: "Всяко упражнение е до 10 въпроса по една тема." },
  { title: "Отговаряй поред", text: "Можеш да се връщаш назад и да пропускаш въпроси." },
  { title: "Виж защо", text: "След всеки отговор има обяснение или насоки за самооценка." },
] as const;

export default async function PracticeTopicsPage() {
  await connection();
  const topics = await listPracticeTopics();
  return <div className="space-y-12 md:space-y-16">
    <CatalogIntro
      breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Тестове" }]} />}
      title="Тестове"
      lede="Избери тема и отговаряй на въпросите един по един. След всеки отговор ще видиш дали е верен и защо. Не е нужна регистрация."
      aside={topics.length > 0 ? <p className="text-caption text-muted">{countPhrase(topics.length, "тема", "теми")} за упражнение</p> : undefined}
    />

    <ol aria-label="Как работят тестовете" className="grid gap-4 md:grid-cols-3">
      {steps.map((step, index) => <li key={step.title} className="flex gap-4 rounded-lg border border-hairline p-4">
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-pill bg-surface-card font-serif text-title text-ink">{index + 1}</span>
        <span className="space-y-1"><span className="block text-label text-ink">{step.title}</span><span className="block text-caption text-muted">{step.text}</span></span>
      </li>)}
    </ol>

    {topics.length === 0
      ? <div className="max-w-reading space-y-4">
        <Feedback>Все още няма публикувани тестове. Можеш да започнеш с учебните материали.</Feedback>
        <Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>
      </div>
      : subjects.map(({ subject, title }) => {
        const group = topics.filter((topic) => topic.subject === subject);
        if (group.length === 0) return null;
        return <section key={subject} aria-labelledby={`subject-${subject}`} className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id={`subject-${subject}`}>{title}</h2>
            <p className="text-caption text-muted">{countPhrase(group.length, "тема", "теми")}</p>
          </div>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{group.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</ul>
        </section>;
      })}
  </div>;
}

function TopicCard({ topic }: { topic: PracticeTopic }) {
  const questions = Math.min(topic.questionCount, practiceSessionSize);
  return <li id={`tema-${topic.id}`} className="learning-scroll-reveal flex min-w-0 scroll-mt-8 flex-col gap-4 rounded-lg bg-surface-card p-4 md:p-6">
    <h3 className="font-serif text-title text-ink [overflow-wrap:anywhere]">{topic.title}</h3>
    <p className="flex items-center gap-2 text-caption text-muted">
      <ListChecks aria-hidden="true" className="size-4 shrink-0" />{questions === 1 ? "1 въпрос" : `${questions} въпроса`} в упражнението
    </p>
    {topic.lessons.length > 0 && <div className="flex gap-2 text-caption">
      <BookOpen aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
      <p>Преговори първо: {topic.lessons.map((lesson, index) => <span key={lesson.slug}>
        {index > 0 && ", "}
        <Link href={`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`} className="text-primary underline underline-offset-4">{lesson.title}</Link>
      </span>)}</p>
    </div>}
    <div className="mt-auto pt-2"><StartPracticeButton topicId={topic.id} /></div>
  </li>;
}
