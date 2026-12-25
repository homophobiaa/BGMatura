export type CatalogTopic = { id: string; parentId: string | null; title: string; slug: string };
export type CatalogLesson = { topicId: string; title: string; slug: string };

export const topicAnchor = (topic: Pick<CatalogTopic, "slug">): string => `tema-${topic.slug}`;

/** The lessons as they stand on the page: topic by topic, a topic's own lessons before those of its subtopics. */
export function lessonsInReadingOrder(topics: readonly CatalogTopic[], lessons: readonly CatalogLesson[], parentId: string | null = null): CatalogLesson[] {
  return topics.filter((topic) => topic.parentId === parentId)
    .flatMap((topic) => [...lessons.filter((lesson) => lesson.topicId === topic.id), ...lessonsInReadingOrder(topics, lessons, topic.id)]);
}

const words = (title: string): string[] => title.toLocaleLowerCase("bg").match(/[\p{L}\p{N}]+/gu) ?? [];

/** The lesson's title already has every word of the topic's: „Лексикални норми“ and „Лексикални норми: пароними…“. */
export function lessonNamesTopic(lesson: Pick<CatalogLesson, "title">, topic: Pick<CatalogTopic, "title">): boolean {
  const inLesson = new Set(words(lesson.title));
  return words(topic.title).every((word) => inLesson.has(word));
}
