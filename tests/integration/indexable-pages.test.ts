import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { listIndexablePaths } from "@/features/seo/server/indexable-pages";
import { getDatabase } from "@/server/database";

const database = getDatabase();
const suffix = randomUUID();
const slugs = {
  author: `seo-author-${suffix}`, draftAuthor: `seo-draft-author-${suffix}`,
  work: `seo-work-${suffix}`, draftWork: `seo-draft-work-${suffix}`,
  topic: `seo-topic-${suffix}`, draftTopic: `seo-draft-topic-${suffix}`,
  lesson: `seo-lesson-${suffix}`, hiddenLesson: `seo-hidden-lesson-${suffix}`,
};
const content = { version: 1, blocks: [{ type: "paragraph", content: [{ type: "text", text: "Тест." }] }] };

beforeAll(async () => {
  const author = await database.author.create({ data: { slug: slugs.author, name: "Автор", context: "Контекст.", status: "PUBLISHED" } });
  await database.author.create({ data: { slug: slugs.draftAuthor, name: "Чернова" } });
  await database.work.create({ data: { slug: slugs.work, title: "Творба", authorId: author.id, genre: "разказ", summary: "Резюме.", status: "PUBLISHED" } });
  await database.work.create({ data: { slug: slugs.draftWork, title: "Чернова", authorId: author.id } });
  const topic = await database.topic.create({ data: { slug: slugs.topic, title: "Тема", subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED" } });
  // A published topic under a draft parent stays hidden, and so does its published lesson.
  const draftParent = await database.topic.create({ data: { slug: slugs.draftTopic, title: "Чернова", subject: "BULGARIAN_LANGUAGE" } });
  const hiddenChild = await database.topic.create({ data: { slug: `${slugs.draftTopic}-child`, title: "Подтема", subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED", parentId: draftParent.id } });
  await database.lesson.create({ data: { slug: slugs.lesson, title: "Урок", topicId: topic.id, status: "PUBLISHED", content } });
  await database.lesson.create({ data: { slug: slugs.hiddenLesson, title: "Скрит", topicId: hiddenChild.id, status: "PUBLISHED", content } });
});

afterAll(async () => {
  await database.lesson.deleteMany({ where: { slug: { in: [slugs.lesson, slugs.hiddenLesson] } } });
  await database.topic.deleteMany({ where: { slug: `${slugs.draftTopic}-child` } });
  await database.topic.deleteMany({ where: { slug: { in: [slugs.topic, slugs.draftTopic] } } });
  await database.work.deleteMany({ where: { slug: { in: [slugs.work, slugs.draftWork] } } });
  await database.author.deleteMany({ where: { slug: { in: [slugs.author, slugs.draftAuthor] } } });
});

describe("indexable pages", () => {
  it("lists published pages and the public static routes, never drafts or private routes", async () => {
    const paths = await listIndexablePaths(database);
    expect(paths).toEqual(expect.arrayContaining([
      "/", "/literatura", "/matura", `/avtori/${slugs.author}`, `/literatura/${slugs.work}`, `/balgarski-ezik/${slugs.lesson}`,
    ]));
    for (const hidden of [slugs.draftAuthor, slugs.draftWork, slugs.hiddenLesson]) {
      expect(paths.some((path) => path.endsWith(`/${hidden}`))).toBe(false);
    }
    expect(paths.filter((path) => /^\/(admin|api|rezultati|istoriya|profil|vhod)|\/opit\//.test(path))).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("drops a page as soon as it is unpublished", async () => {
    await database.work.update({ where: { slug: slugs.work }, data: { status: "DRAFT" } });
    expect(await listIndexablePaths(database)).not.toContain(`/literatura/${slugs.work}`);
    await database.work.update({ where: { slug: slugs.work }, data: { status: "PUBLISHED" } });
    expect(await listIndexablePaths(database)).toContain(`/literatura/${slugs.work}`);
  });
});
