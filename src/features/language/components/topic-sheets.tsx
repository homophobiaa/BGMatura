import Link from "next/link";

import { SharedElement } from "@/features/learning/components/shared-element";
import { lessonNamesTopic, topicAnchor, type CatalogLesson, type CatalogTopic } from "../lesson-order";

/**
 * The published language topics: every main topic is a page of a notebook with its lessons as lines. A subtopic is
 * named only when its lesson does not already say it. Every topic keeps its `#tema-…` anchor, which lessons link to.
 */
export function TopicSheets({ topics, lessons }: { topics: CatalogTopic[]; lessons: CatalogLesson[] }) {
  return <ul className="topic-sheets">{topics.filter((topic) => topic.parentId === null).map((topic) =>
    <li key={topic.id} id={topicAnchor(topic)} className="notebook-sheet topic-sheet">
      <h2>{topic.title}</h2>
      <TopicLessons topic={topic} topics={topics} lessons={lessons} />
    </li>)}</ul>;
}

function TopicLessons({ topic, topics, lessons }: { topic: CatalogTopic; topics: CatalogTopic[]; lessons: CatalogLesson[] }) {
  const own = lessons.filter((lesson) => lesson.topicId === topic.id);
  const subtopics = topics.filter((candidate) => candidate.parentId === topic.id);
  return <>
    {own.length > 0 && <ul>{own.map((lesson) => <li key={lesson.slug} className="topic-lesson">
      <SharedElement kind="lesson" slug={lesson.slug} part="title">
        <Link href={`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`} prefetch={true}>{lesson.title}</Link>
      </SharedElement>
    </li>)}</ul>}
    {own.length === 0 && subtopics.length === 0 && <p className="mt-3 text-muted">Все още няма публикувани уроци към тази тема.</p>}
    {subtopics.length > 0 && <ul>{subtopics.map((subtopic) => {
      const [only, ...others] = lessons.filter((lesson) => lesson.topicId === subtopic.id);
      const named = only && others.length === 0 && lessonNamesTopic(only, subtopic);
      return <li key={subtopic.id} id={topicAnchor(subtopic)} className="scroll-mt-28">
        {!named && <h3>{subtopic.title}</h3>}
        <TopicLessons topic={subtopic} topics={topics} lessons={lessons} />
      </li>;
    })}</ul>}
  </>;
}
