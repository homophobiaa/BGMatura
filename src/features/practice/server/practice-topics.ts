import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { practiceQuestionWhere } from "@/features/attempts/server/start";
import { publishedTopicIds } from "@/features/topics/server/visibility";
import { getDatabase } from "@/server/database";
import type { PracticeCatalog, PracticeCatalogTopic } from "../practice-selection";

/** Everything a visitor can practise now. Topics and works without questions are left out. */
export async function readPracticeCatalog(database: PrismaClient = getDatabase()): Promise<PracticeCatalog> {
  const visible = await publishedTopicIds(database);
  const [topics, works, questions] = await Promise.all([
    database.topic.findMany({
      where: { id: { in: [...visible] }, questions: { some: {} } },
      orderBy: [{ subject: "asc" }, { position: "asc" }, { title: "asc" }, { id: "asc" }],
      select: { id: true, title: true, slug: true, subject: true },
    }),
    database.work.findMany({
      where: { status: "PUBLISHED", author: { status: "PUBLISHED" }, questions: { some: {} } },
      orderBy: [{ title: "asc" }, { id: "asc" }],
      select: { id: true, title: true, author: { select: { name: true } } },
    }),
    database.question.findMany({
      where: practiceQuestionWhere([...visible]),
      select: {
        topics: { orderBy: { topicId: "asc" }, select: { topicId: true } },
        works: { orderBy: { workId: "asc" }, select: { workId: true } },
      },
    }),
  ]);

  const groups = new Map<string, PracticeCatalog["groups"][number]>();
  const counts = new Map<string, number>();
  for (const question of questions) {
    const topicIds = question.topics.map(({ topicId }) => topicId).filter((id) => visible.has(id));
    const workIds = question.works.map(({ workId }) => workId);
    const key = [...topicIds, "/", ...workIds].join();
    const group = groups.get(key) ?? { topicIds, workIds, count: 0 };
    group.count += 1;
    groups.set(key, group);
    for (const id of [...topicIds, ...workIds]) counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  const withCount = <T extends { id: string }>(item: T) => ({ ...item, questionCount: counts.get(item.id) ?? 0 });
  return {
    topics: topics.map(withCount).filter(({ questionCount }) => questionCount > 0),
    works: works.map(({ id, title, author }) => withCount({ id, title, author: author.name })).filter(({ questionCount }) => questionCount > 0),
    groups: [...groups.values()],
  };
}

/** One public practice topic, or null when it is hidden or has no usable questions. */
export async function findPracticeTopic(topicId: string, database: PrismaClient = getDatabase()): Promise<PracticeCatalogTopic | null> {
  const { topics } = await readPracticeCatalog(database);
  return topics.find((topic) => topic.id === topicId) ?? null;
}

/** Practice topics whose questions are about this work, for the work page. */
export async function listPracticeTopicsForWork(workId: string, database: PrismaClient = getDatabase()): Promise<PracticeCatalogTopic[]> {
  const { topics, groups } = await readPracticeCatalog(database);
  const linked = new Set(groups.filter(({ workIds }) => workIds.includes(workId)).flatMap(({ topicIds }) => topicIds));
  return topics.filter(({ id }) => linked.has(id));
}
