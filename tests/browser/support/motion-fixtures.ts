import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";

import { assertTestDatabaseUrl } from "../../../scripts/database-target";
import { PrismaClient } from "../../../src/generated/prisma/client";

/**
 * Published learning content for the motion checks: an author with a long work (so reading pages
 * scroll and the progress indicator moves) and a language lesson. Each test file gets its own copy;
 * a fixed suffix gives pages that look the same in every run.
 */
export function createMotionContent(suffix: string = randomUUID()) {
  const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
  const slugs = { author: `motion-author-${suffix}`, work: `motion-work-${suffix}`, topic: `motion-topic-${suffix}`, lesson: `motion-lesson-${suffix}` };
  const long = "Тестов текст за проверка на движението при четене. ".repeat(120);

  return {
    suffix,
    slugs,
    async create() {
      const author = await database.author.create({ data: { name: `Автор ${suffix}`, slug: slugs.author, context: long, status: "PUBLISHED", birthYear: 1850, deathYear: 1921 } });
      await database.work.create({ data: {
        title: `Произведение ${suffix}`, slug: slugs.work, authorId: author.id, genre: "разказ", summary: long,
        themes: ["Тема"], importantIdeas: ["Идея"], interpretation: long, status: "PUBLISHED", year: 1894,
      } });
      const topic = await database.topic.create({ data: { title: `Тема ${suffix}`, slug: slugs.topic, subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED" } });
      await database.lesson.create({ data: { title: `Урок ${suffix}`, slug: slugs.lesson, topicId: topic.id, status: "PUBLISHED", content: {
        version: 1, blocks: [
          { type: "heading", level: 2, text: "Първа част" },
          { type: "paragraph", content: [{ type: "text", text: long }] },
          { type: "heading", level: 2, text: "Втора част" },
          { type: "example", title: "Пример", content: [{ type: "text", text: long }] },
          { type: "heading", level: 2, text: "Трета част" },
          { type: "rule", title: "Тестово правило", cases: [{ when: "Първи случай", write: "-а", example: "Пример" }, { when: "Втори случай", write: "-б", example: "" }] },
          { type: "comparison", title: "Тестово сравнение", pairs: [{ wrong: "Грешен пример", right: "Верен пример", why: "Причина" }] },
          { type: "choice", question: "Тестово упражнение", options: ["първо", "второ"], correct: 1, explanation: "Обяснение" },
          { type: "paragraph", content: [{ type: "text", text: long }] },
        ],
      } } });
    },
    async remove() {
      await database.lesson.deleteMany({ where: { slug: slugs.lesson } });
      await database.topic.deleteMany({ where: { slug: slugs.topic, subject: "BULGARIAN_LANGUAGE" } });
      await database.work.deleteMany({ where: { slug: slugs.work } });
      await database.author.deleteMany({ where: { slug: slugs.author } });
      await database.$disconnect();
    },
  };
}

/** Every page with expressive or content-tier motion. Fixture pages are added per run. */
export function motionSurfaces(slugs: { author: string; work: string; lesson: string }) {
  return [
    { name: "начало", path: "/" },
    { name: "учи", path: "/uchi" },
    { name: "за проекта", path: "/za-proekta" },
    { name: "автори", path: "/avtori" },
    { name: "автор", path: `/avtori/${slugs.author}` },
    { name: "хронология", path: "/avtori?izgled=hronologiya" },
    { name: "литература", path: "/literatura" },
    { name: "произведение", path: `/literatura/${slugs.work}` },
    { name: "български език", path: "/balgarski-ezik" },
    { name: "урок", path: `/balgarski-ezik/${slugs.lesson}` },
    { name: "тестове", path: "/testove" },
    { name: "пробна матура", path: "/matura" },
  ] as const;
}
