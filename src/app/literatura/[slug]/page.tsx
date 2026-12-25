import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { StudyText } from "@/components/learning-content";
import { countPhrase } from "@/features/learning/catalog-text";
import { SceneCard, sceneGridClass } from "@/features/learning/components/learning-card";
import { SceneHead } from "@/features/learning/components/scene-head";
import { PracticeCard, StudyItems, StudyLayout, StudySection } from "@/features/learning/components/study-layout";
import { readPublicWork } from "@/features/learning/server/page-reading";
import { learningPageMetadata, missingLearningMetadata, studyDescription } from "@/features/learning/server/page-metadata";
import { StartPracticeButton } from "@/features/practice/components/start-practice-button";
import { sceneForWork } from "@/features/scenes/scene-names";
import { listRelatedWorks } from "@/features/literature/server/catalog";
import { readPracticeCatalog } from "@/features/practice/server/practice-topics";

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
  const [practiceCatalog, relatedWorks] = await Promise.all([readPracticeCatalog(), listRelatedWorks(work)]);
  const questionCount = practiceCatalog.works.find(({ id }) => id === work.id)?.questionCount ?? 0;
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
  ];
  const authorHref = work.author && `/avtori/${encodeURIComponent(work.author.slug)}`;
  return <article id={readingArticleId} className="reading-article study-page space-y-10 md:space-y-14">
    <SceneHead record={{ kind: "work", slug: work.slug }} title={work.title} scene={sceneForWork(work.slug, work.topic?.slug)}
      breadcrumbs={<Breadcrumbs items={[{ label: "Литература", href: "/literatura" }, { label: work.title }]} />}>
      <p className="mt-3">
        {work.author && authorHref && <Link href={authorHref} prefetch={true} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{work.author.name}</Link>}
        {work.genre && <>{work.author && " · "}<span>{work.genre}</span></>}
        {work.year !== null && <>{(work.author || work.genre) && " · "}<time dateTime={String(work.year)}>{work.year}</time></>}
      </p>
      {work.topic && <p>Тема: <Link href={`/literatura?topic=${encodeURIComponent(work.topic.slug)}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{work.topic.title}</Link></p>}
    </SceneHead>
    <StudyLayout articleId={readingArticleId} chapters={chapters} beside={(work.year !== null || questionCount > 0) && <>
      {work.year !== null && <p className="font-hand text-[1.5rem] leading-tight text-pen">Запомни годината: {work.year}</p>}
      {questionCount > 0 && <PracticeCard title="Провери се" text={`${countPhrase(questionCount, "въпрос", "въпроса")} върху произведението, с обяснение след всеки отговор.`}>
        <StartPracticeButton from={{ workIds: [work.id] }} label="Упражни творбата" />
      </PracticeCard>}
    </>}>
      {work.summary?.trim() && <StudySection id="nakratko" title="Накратко"><StudyText text={work.summary} lead /></StudySection>}
      {notes.map(({ id, title, text }) => <StudySection key={id} id={id} title={title}><StudyText text={text} /></StudySection>)}
      {lists.map(({ id, title, items }) => <StudySection key={id} id={id} title={title}><StudyItems items={items} /></StudySection>)}
      {work.interpretation?.trim() && <StudySection id="nasoki" title="Насоки за прочит"><StudyText text={work.interpretation} /></StudySection>}
    </StudyLayout>
    {relatedWorks.length > 0 && <section aria-labelledby="related-works" className="border-t border-hairline pt-10">
      <h2 id="related-works" className="mb-6 text-[2rem]">Продължи с</h2>
      <ul className={sceneGridClass}>{relatedWorks.map((related) => <li key={related.slug} className="min-w-0">
        <SceneCard kind="work" slug={related.slug} href={`/literatura/${encodeURIComponent(related.slug)}`} title={related.title} titleLevel="h3" scene={related.scene} detail={related.author ?? undefined} />
      </li>)}</ul>
    </section>}
  </article>;
}
