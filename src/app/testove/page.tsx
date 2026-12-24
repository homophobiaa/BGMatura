import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import type { CSSProperties } from "react";
import { BookOpen, Lightbulb, ListChecks, MousePointerClick, SpellCheck } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { EmptyState } from "@/components/empty-state";
import { countFact, countPhrase } from "@/features/learning/catalog-text";
import { CatalogIntro } from "@/features/learning/components/catalog-intro";
import { StartPracticeButton } from "@/features/practice/components/start-practice-button";
import { listPracticeTopics, practiceSessionSize, type PracticeTopic } from "@/features/practice/server/practice-topics";

export const metadata: Metadata = {
  title: "Тестове по теми — BG Matura",
  description: "Упражнения по теми с обяснения към отговорите. Без регистрация.",
  alternates: { canonical: "/testove" },
};

const subjects = [
  { subject: "LITERATURE", title: "Литература", Icon: BookOpen },
  { subject: "BULGARIAN_LANGUAGE", title: "Български език", Icon: SpellCheck },
] as const;

const steps = [
  { title: "Избери тема", text: "Всяко упражнение е до 10 въпроса по една тема.", Icon: ListChecks },
  { title: "Отговаряй поред", text: "Можеш да се връщаш назад и да пропускаш въпроси.", Icon: MousePointerClick },
  { title: "Виж защо", text: "След всеки отговор има обяснение или насоки за самооценка.", Icon: Lightbulb },
] as const;

export default async function PracticeTopicsPage() {
  await connection();
  const topics = await listPracticeTopics();
  return <div className="space-y-12 md:space-y-16">
    <CatalogIntro
      breadcrumbs={<Breadcrumbs items={[{ label: "Учи", href: "/uchi" }, { label: "Тестове" }]} />}
      eyebrow="Упражнения по теми"
      title="Тестове"
      lede="Избери тема и отговаряй на въпросите един по един. След всеки отговор ще видиш дали е верен и защо. Не е нужна регистрация."
      illustration="checklist"
      facts={topics.length > 0 ? [countFact(topics.length, "тема", "теми"), { value: `до ${practiceSessionSize}`, label: "въпроса на упражнение" }] : []}
    />

    <ol aria-label="Как работят тестовете" className="enter-stagger grid gap-4 md:grid-cols-3">
      {steps.map(({ title, text, Icon }, index) => <li key={title} className="flex gap-4 rounded-lg border border-hairline bg-canvas p-4 md:p-5">
        <span aria-hidden="true" className="icon-badge bg-surface-card"><Icon /></span>
        <span className="space-y-1">
          <span className="block text-caption text-primary">Стъпка {index + 1}</span>
          <span className="block text-label text-ink">{title}</span>
          <span className="block text-caption text-muted">{text}</span>
        </span>
      </li>)}
    </ol>

    {topics.length === 0
      ? <EmptyState illustration="checklist"
        actions={<Link href="/uchi" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Към учебните материали</Link>}>
        Все още няма публикувани тестове. Можеш да започнеш с учебните материали.
      </EmptyState>
      : subjects.map(({ subject, title, Icon }) => {
        const group = topics.filter((topic) => topic.subject === subject);
        if (group.length === 0) return null;
        return <section key={subject} aria-labelledby={`subject-${subject}`} className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-hairline pb-4">
            <h2 id={`subject-${subject}`} className="section-heading flex items-center gap-3">
              <span aria-hidden="true" className="icon-badge bg-surface-card"><Icon /></span>{title}
            </h2>
            <p className="reveal-pop rounded-pill bg-surface-card px-3 py-1 text-label text-ink">{countPhrase(group.length, "тема", "теми")}</p>
          </div>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{group.map((topic) => <TopicCard key={topic.id} topic={topic} />)}</ul>
        </section>;
      })}
  </div>;
}

function TopicCard({ topic }: { topic: PracticeTopic }) {
  const questions = Math.min(topic.questionCount, practiceSessionSize);
  return <li id={`tema-${topic.id}`} className="learning-scroll-reveal min-w-0 scroll-mt-8">
    <div className="card-lift flex h-full flex-col gap-4 rounded-lg bg-surface-card p-4 md:p-6">
      <h3 className="font-serif text-title text-ink [overflow-wrap:anywhere]">{topic.title}</h3>
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-caption text-muted">
          <ListChecks aria-hidden="true" className="size-4 shrink-0" />{questions === 1 ? "1 въпрос" : `${questions} въпроса`} в упражнението
        </p>
        <QuestionMeter count={questions} />
      </div>
      {topic.lessons.length > 0 && <div className="flex gap-2 text-caption">
        <BookOpen aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
        <p>Преговори първо: {topic.lessons.map((lesson, index) => <span key={lesson.slug}>
          {index > 0 && ", "}
          <Link href={`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`} className="text-primary underline underline-offset-4">{lesson.title}</Link>
        </span>)}</p>
      </div>}
      {topic.works.length > 0 && <div className="flex gap-2 text-caption">
        <BookOpen aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
        <p>Произведения: {topic.works.map((work, index) => <span key={work.slug}>
          {index > 0 && ", "}
          <Link href={`/literatura/${encodeURIComponent(work.slug)}`} className="text-primary underline underline-offset-4">{work.title}</Link>
        </span>)}</p>
      </div>}
      <div className="mt-auto pt-2"><StartPracticeButton topicId={topic.id} /></div>
    </div>
  </li>;
}

/** One segment per question in a session, out of the largest session: a picture of the count beside it. */
function QuestionMeter({ count }: { count: number }) {
  // `.question-meter` fills the segments one after another as the card scrolls in (scroll-motion.css).
  return <span aria-hidden="true" className="question-meter flex gap-1">
    {Array.from({ length: practiceSessionSize }, (_, index) => <span key={index} style={{ "--segment-index": index } as CSSProperties}
      className={`h-1.5 flex-1 rounded-pill ${index < count ? "bg-coral-decorative" : "bg-surface-strong"}`} />)}
  </span>;
}
