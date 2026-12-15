import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { countPhrase } from "@/features/learning/catalog-text";
import { SharedElement } from "@/features/learning/components/shared-element";

export type CatalogTopic = { id: string; parentId: string | null; title: string; slug: string };
export type CatalogLesson = { topicId: string; title: string; slug: string };

export function topicAnchor(topic: Pick<CatalogTopic, "slug">) {
  return `tema-${topic.slug}`;
}

/** Lessons of a topic and of every topic below it. */
export function countLessonsInTopic(topicId: string, topics: CatalogTopic[], lessons: CatalogLesson[]): number {
  const own = lessons.filter((lesson) => lesson.topicId === topicId).length;
  return topics.filter((topic) => topic.parentId === topicId)
    .reduce((sum, child) => sum + countLessonsInTopic(child.id, topics, lessons), own);
}

/**
 * The published language topics as nested sections. Top-level topics are page sections with
 * their own heading, subtopics are nested beneath them, and each lesson is a row that opens
 * (and morphs into) the lesson page. Every topic keeps its `#tema-…` anchor for lesson links.
 */
export function TopicTree({ topics, lessons, parentId = null, depth = 0 }: {
  topics: CatalogTopic[];
  lessons: CatalogLesson[];
  parentId?: string | null;
  depth?: number;
}) {
  const children = topics.filter((topic) => topic.parentId === parentId);
  if (!children.length) return null;
  return <ul className={depth === 0 ? "space-y-12" : "mt-6 space-y-6"}>{children.map((topic) => {
    const topicLessons = lessons.filter((lesson) => lesson.topicId === topic.id);
    const hasSubtopics = topics.some((candidate) => candidate.parentId === topic.id);
    const lessonCount = countLessonsInTopic(topic.id, topics, lessons);
    return <li key={topic.id} id={topicAnchor(topic)}
      className={depth === 0 ? "learning-scroll-reveal scroll-mt-8" : "scroll-mt-8 border-l-2 border-hairline pl-4 md:pl-6"}>
      <TopicHeading depth={depth} title={topic.title} />
      {depth === 0 && <p className="mt-2 text-caption text-muted">{countPhrase(lessonCount, "урок", "урока")}</p>}
      {topicLessons.length > 0
        ? <ul className="mt-4 grid gap-3 md:grid-cols-2">{topicLessons.map((lesson) => <li key={lesson.slug} className="min-w-0"><LessonRow lesson={lesson} /></li>)}</ul>
        : !hasSubtopics && <p className="mt-4 text-caption text-muted">Все още няма публикувани уроци към тази тема.</p>}
      <TopicTree topics={topics} lessons={lessons} parentId={topic.id} depth={depth + 1} />
    </li>;
  })}</ul>;
}

function TopicHeading({ depth, title }: { depth: number; title: string }) {
  if (depth === 0) return <h2 className="text-display-md [overflow-wrap:anywhere]">{title}</h2>;
  if (depth === 1) return <h3 className="font-sans text-title text-ink [overflow-wrap:anywhere]">{title}</h3>;
  return <p className="text-label text-ink [overflow-wrap:anywhere]">{title}</p>;
}

function LessonRow({ lesson }: { lesson: CatalogLesson }) {
  return <SharedElement kind="lesson" slug={lesson.slug} part="surface">
    <div className="group relative flex min-h-14 items-center justify-between gap-4 rounded-md bg-surface-card px-4 py-3 transition-shadow duration-(--duration-fast) ease-standard hover:shadow-[inset_0_0_0_1px_var(--border-control)] motion-reduce:transition-none">
      <SharedElement kind="lesson" slug={lesson.slug} part="title">
        <span className="min-w-0 font-serif text-body-lg">
          <Link href={`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`} prefetch={true}
            className="text-primary underline underline-offset-4 group-hover:decoration-2 focus-visible:outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary [overflow-wrap:anywhere]">
            {lesson.title}
          </Link>
        </span>
      </SharedElement>
      <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-muted group-hover:text-primary" />
    </div>
  </SharedElement>;
}
