import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { LearningContent, learningContentChapters } from "@/components/learning-content";
import { DetailHeader } from "@/features/learning/components/detail-header";
import { ReadingLayout } from "@/features/learning/components/reading-layout";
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
  const practice = await findPracticeTopic(lesson.topic.id);
  const topicHref = `/balgarski-ezik#tema-${encodeURIComponent(lesson.topic.slug)}`;
  const chapters = learningContentChapters(lesson.content, headingIdPrefix);
  if (practice) chapters.push({ id: "practice-heading", title: "Упражни темата" });
  return <article id={readingArticleId} className="reading-article space-y-8 md:space-y-12">
    <Breadcrumbs items={[{ label: "Български език", href: "/balgarski-ezik" }, { label: lesson.topic.title, href: topicHref }, { label: lesson.title }]} />
    <DetailHeader kind="lesson" slug={lesson.slug} title={lesson.title} eyebrow={<>Урок · <span className="text-ink">{lesson.topic.title}</span></>}>
      <nav aria-label="Навигация на урока" className="flex flex-wrap gap-x-6">
        <Link href="/balgarski-ezik" prefetch={true} className="inline-flex min-h-11 items-center gap-2 text-label text-primary underline underline-offset-4">
          <ArrowLeft aria-hidden="true" className="size-4" />Всички теми
        </Link>
        <Link href={topicHref} prefetch={true} className="inline-flex min-h-11 items-center text-label text-primary underline underline-offset-4">{lesson.topic.title}</Link>
      </nav>
    </DetailHeader>
    <ReadingLayout articleId={readingArticleId} chapters={chapters}>
      <LearningContent content={lesson.content} headingIdPrefix={headingIdPrefix} />
      {practice && <section aria-labelledby="practice-heading" className="reveal-zoom max-w-reading space-y-4 rounded-lg border border-hairline bg-surface-soft p-4 md:p-6">
        <h2 id="practice-heading" className="section-heading">Упражни темата</h2>
        <p>Провери знанията си с въпроси по „{practice.title}“. След всеки отговор ще видиш дали е верен и защо.</p>
        <StartPracticeButton from={{ topicIds: [practice.id] }} />
      </section>}
    </ReadingLayout>
  </article>;
}
