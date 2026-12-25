import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { LearningContent, learningContentChapters } from "@/components/learning-content";
import { lessonNamesTopic, lessonsInReadingOrder, topicAnchor } from "@/features/language/lesson-order";
import { getLanguageCatalog } from "@/features/language/server/published-lessons";
import { countPhrase } from "@/features/learning/catalog-text";
import { SceneHead } from "@/features/learning/components/scene-head";
import { PracticeCard, StudyLayout } from "@/features/learning/components/study-layout";
import { readPublicLesson } from "@/features/learning/server/page-reading";
import { learningPageMetadata, missingLearningMetadata } from "@/features/learning/server/page-metadata";
import { StartPracticeButton } from "@/features/practice/components/start-practice-button";
import { findPracticeTopic } from "@/features/practice/server/practice-topics";

const readingArticleId = "lesson-article";
/** Lesson headings get ids `razdel-<block index>` for the table of contents. */
const headingIdPrefix = "razdel-";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const lesson = await readPublicLesson(slug);
  return lesson ? learningPageMetadata(lesson.title, `${lesson.title}: правила, обяснения и примери по темата „${lesson.topic.title}“.`, `/balgarski-ezik/${encodeURIComponent(lesson.slug)}`) : missingLearningMetadata();
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const lesson = await readPublicLesson(slug);
  if (!lesson) notFound();
  const [practice, catalog] = await Promise.all([findPracticeTopic(lesson.topic.id), getLanguageCatalog()]);
  const ordered = lessonsInReadingOrder(catalog.topics, catalog.lessons);
  const next = ordered[ordered.findIndex((candidate) => candidate.slug === lesson.slug) + 1];
  const topicHref = `/balgarski-ezik#${encodeURIComponent(topicAnchor(lesson.topic))}`;
  const topicCrumb = lessonNamesTopic(lesson, lesson.topic) ? [] : [{ label: lesson.topic.title, href: topicHref }];
  return <article id={readingArticleId} className="reading-article study-page space-y-10 md:space-y-14">
    <SceneHead record={{ kind: "lesson", slug: lesson.slug }} title={lesson.title} scene="wide-language"
      breadcrumbs={<Breadcrumbs items={[{ label: "Български език", href: "/balgarski-ezik" }, ...topicCrumb, { label: lesson.title }]} />} />
    <StudyLayout articleId={readingArticleId} chapters={learningContentChapters(lesson.content, headingIdPrefix)} beside={practice &&
      <PracticeCard title="Провери се" text={`${countPhrase(practice.questionCount, "въпрос", "въпроса")} по „${practice.title}“, с обяснение след всеки отговор.`}>
        <StartPracticeButton from={{ topicIds: [practice.id] }} label="Упражни темата" />
      </PracticeCard>}>
      <LearningContent content={lesson.content} headingIdPrefix={headingIdPrefix} />
    </StudyLayout>
    <nav aria-label="Навигация на урока" className="border-t border-hairline pt-6">
      {next && <p className="mb-2">
        <span className="block text-muted">Следващ урок</span>
        <Link href={`/balgarski-ezik/${encodeURIComponent(next.slug)}`} prefetch={true} className="inline-flex min-h-11 items-center gap-3 font-serif text-[1.5rem] font-bold leading-tight underline underline-offset-4">{next.title}<ArrowRight aria-hidden="true" className="size-6 shrink-0" /></Link>
      </p>}
      <Link href={topicHref} prefetch={true} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{topicCrumb.length > 0 ? lesson.topic.title : "Всички уроци"}</Link>
    </nav>
  </article>;
}
