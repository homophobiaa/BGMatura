import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { publishedTopicIds } from "@/features/topics/server/visibility";

export interface RelatedStudy {
  /** Published works (with a published author) the question is about. */
  readonly works: readonly { readonly slug: string; readonly title: string }[];
  /** Published lessons under the question's visible topics, at most three per topic. */
  readonly lessons: readonly { readonly slug: string; readonly title: string }[];
}

type StudyDatabase = Pick<Prisma.TransactionClient, "question" | "topic">;

/**
 * Where to study next for each question of a finished attempt. It reads the current public content, not
 * the attempt's snapshot: links must point at pages that exist now, and nothing unpublished is linked.
 */
export async function findRelatedStudy(database: StudyDatabase, questionIds: readonly string[]): Promise<Record<string, RelatedStudy>> {
  if (questionIds.length === 0) return {};
  const visibleTopics = await publishedTopicIds(database);
  const questions = await database.question.findMany({
    where: { id: { in: [...questionIds] } },
    select: {
      id: true,
      works: { select: { work: { select: { slug: true, title: true, status: true, author: { select: { status: true } } } } } },
      topics: { select: { topicId: true, topic: { select: {
        lessons: { where: { status: "PUBLISHED" }, orderBy: [{ title: "asc" }, { id: "asc" }], take: 3, select: { slug: true, title: true } },
      } } } },
    },
  });
  return Object.fromEntries(questions.map((question) => {
    const works = question.works
      .filter(({ work }) => work.status === "PUBLISHED" && work.author.status === "PUBLISHED")
      .map(({ work }) => ({ slug: work.slug, title: work.title }));
    const lessons = new Map<string, { slug: string; title: string }>();
    for (const link of question.topics) {
      if (!visibleTopics.has(link.topicId)) continue;
      for (const lesson of link.topic.lessons) lessons.set(lesson.slug, lesson);
    }
    return [question.id, { works, lessons: [...lessons.values()] }];
  }));
}
