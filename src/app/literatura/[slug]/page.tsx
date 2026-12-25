import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { LearningContent, StudyText } from "@/components/learning-content";
import { DetailHeader } from "@/features/learning/components/detail-header";
import { ReadingLayout } from "@/features/learning/components/reading-layout";
import { readPublicWork } from "@/features/learning/server/page-reading";
import { learningPageMetadata, missingLearningMetadata, studyDescription } from "@/features/learning/server/page-metadata";
import { StartPracticeButton } from "@/features/practice/components/start-practice-button";
import { sceneForWork } from "@/features/scenes/scene-names";
import { listPracticeTopicsForWork } from "@/features/practice/server/practice-topics";

const readingArticleId = "work-article";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const work = await readPublicWork(slug);
  return work ? learningPageMetadata(work.title, studyDescription(work.summary, `Учебни материали за „${work.title}“.`), `/literatura/${encodeURIComponent(work.slug)}`) : missingLearningMetadata();
}

export default async function WorkPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const work = await readPublicWork(slug);
  if (!work) notFound();
  const practiceTopics = await listPracticeTopicsForWork(work.id);
  const notes = [
    { id: "sazdavane", title: "Създаване и публикуване", text: work.creationContext },
    { id: "zaglavie", title: "Смисъл на заглавието", text: work.titleMeaning },
    { id: "kompozitsiya", title: "Композиция", text: work.composition },
  ].flatMap(({ id, title, text }) => text?.trim() ? [{ id, title, text }] : []);
  const lists = [
    { id: "temi", title: "Теми", items: work.themes },
    { id: "geroi", title: "Герои", items: work.characters },
    { id: "idei", title: "Важни идеи", items: work.importantIdeas },
  ].filter(({ items }) => items.length > 0);
  const chapters = [
    ...(work.summary?.trim() ? [{ id: "nakratko", title: "Накратко" }] : []),
    ...notes.map(({ id, title }) => ({ id, title })),
    ...lists.map(({ id, title }) => ({ id, title })),
    ...(work.interpretation?.trim() ? [{ id: "nasoki", title: "Насоки за прочит" }] : []),
    ...(practiceTopics.length > 0 ? [{ id: "practice-heading", title: "Упражнения" }] : []),
  ];
  return <article id={readingArticleId} className="reading-article space-y-8 md:space-y-12">
    <div className="flex flex-wrap items-center justify-between gap-x-6">
      <Breadcrumbs items={[
        { label: "Литература", href: "/literatura" },
        ...(work.author ? [{ label: work.author.name, href: `/avtori/${encodeURIComponent(work.author.slug)}` }] : []),
        { label: work.title },
      ]} />
      <Link href="/literatura" prefetch={true} className="inline-flex min-h-11 items-center gap-2 text-label text-primary underline underline-offset-4">
        <ArrowLeft aria-hidden="true" className="size-4" />Към всички произведения
      </Link>
    </div>
    <DetailHeader kind="work" slug={work.slug} title={work.title} scene={sceneForWork(work.slug, work.topic?.slug)}
      eyebrow={<>Произведение{work.genre && <> · <span className="text-ink">{work.genre}</span></>}{work.year !== null && <> · <time dateTime={String(work.year)} className="tabular-nums text-ink">{work.year}</time></>}</>}>
      {work.author && <p><Link href={`/avtori/${encodeURIComponent(work.author.slug)}`} prefetch={true} className="inline-flex min-h-11 items-center text-body-lg text-primary underline underline-offset-4">{work.author.name}</Link></p>}
      {work.topic && <p>Тема: <Link href={`/literatura?topic=${encodeURIComponent(work.topic.slug)}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{work.topic.title}</Link></p>}
    </DetailHeader>
    <ReadingLayout articleId={readingArticleId} chapters={chapters}>
      {work.summary?.trim() && <section aria-labelledby="nakratko" className="space-y-4"><h2 id="nakratko" className="section-heading">Накратко</h2><StudyText text={work.summary} /></section>}
      {notes.map(({ id, title, text }) => <section key={id} aria-labelledby={id} className="space-y-4"><h2 id={id} className="section-heading">{title}</h2><StudyText text={text} /></section>)}
      {lists.length > 0 && <div className={lists.length > 1 ? "grid gap-8 lg:grid-cols-2" : ""}>
        {lists.map(({ id, title, items }, index) => <section key={id} aria-labelledby={id} className={`${index % 2 === 0 ? "reveal-left" : "reveal-right"} min-w-0 space-y-4 rounded-lg bg-surface-soft p-4 md:p-6`}>
          <h2 id={id} className="section-heading">{title}</h2>
          <LearningContent content={{ version: 1, blocks: [{ type: "list", ordered: false, items: items.map((text) => [{ type: "text", text }]) }] }} />
        </section>)}
      </div>}
      {work.interpretation?.trim() && <section aria-labelledby="nasoki" className="space-y-4"><h2 id="nasoki" className="section-heading">Насоки за прочит</h2><StudyText text={work.interpretation} /></section>}
      {practiceTopics.length > 0 && <section aria-labelledby="practice-heading" className="reveal-zoom space-y-4 rounded-lg border border-hairline bg-canvas p-4 md:p-6">
        <h2 id="practice-heading" className="section-heading">Упражнения</h2>
        <p className="max-w-reading">Провери колко добре познаваш произведението с въпроси по темите му. След всеки отговор ще видиш обяснение.</p>
        <ul className="grid gap-4 md:grid-cols-2">{practiceTopics.map((topic) => <li key={topic.id} className="reveal-rise space-y-3 rounded-md bg-surface-soft p-4">
          <p className="text-label text-ink">{topic.title}</p>
          <StartPracticeButton from={{ topicIds: [topic.id] }} label={`Упражни „${topic.title}“`} variant="secondary" />
        </li>)}</ul>
      </section>}
    </ReadingLayout>
  </article>;
}
