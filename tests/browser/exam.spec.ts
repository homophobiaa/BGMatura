import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";
import { seriousAxeViolations } from "./support/axe";

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
const prefix = `browser-exam-${randomUUID()}`;
const examTitle = `Тестова матура ${prefix}`;
const questionIds: string[] = [];
let configurationId: string;
let topicId: string;
const provenance = { create: { origin: "ORIGINAL", editorName: "Fixture", reviewStatus: "REVIEWED", reviewedAt: new Date(), reviewedBy: "fixture" } } as const;
let examId: string;

test.beforeAll(async () => {
  // A reused worker runs beforeAll again after afterAll deleted the last fixtures: start from an empty list.
  questionIds.length = 0;
  const topic = await database.topic.create({ data: { title: `Тема ${prefix}`, slug: prefix, subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED" } });
  topicId = topic.id;
  const choice = await database.question.create({ data: {
    subject: "BULGARIAN_LANGUAGE", type: "MULTIPLE_CHOICE", assessmentMode: "OBJECTIVE", prompt: "Коя дума е съществително?",
    maximumPoints: 1, explanation: "Тестово обяснение за избора.", provenance,
    options: { create: [{ text: "бягам", position: 0 }, { text: "маса", position: 1 }] },
  }, include: { options: true } });
  const correct = choice.options.find((option) => option.text === "маса");
  if (!correct) throw new Error("Fixture option is missing");
  await database.question.update({ where: { id: choice.id }, data: { correctOptionId: correct.id, status: "PUBLISHED" } });
  const short = await database.question.create({ data: {
    subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED", type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE", prompt: "Напиши думата „тест“.",
    maximumPoints: 2, explanation: "Тестово обяснение за краткия отговор.", acceptedAnswers: ["тест"], provenance,
  } });
  const written = await database.question.create({ data: {
    subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED", type: "EXTENDED_RESPONSE", assessmentMode: "SELF_REVIEW", prompt: "Опиши тестовата тема.",
    referenceGuidance: "Тестови насоки за самооценка.", provenance,
  } });
  questionIds.push(choice.id, short.id, written.id);
  await database.questionTopic.createMany({ data: questionIds.map((questionId) => ({ questionId, topicId, subject: "BULGARIAN_LANGUAGE" })) });
  const configuration = await database.examConfiguration.create({ data: {
    targetYear: 2091, session: prefix, version: 1, verification: "CONDITIONAL",
    blueprint: {
      formatVersion: 1, sources: ["https://example.test/blueprint"], checkedOn: "2026-12-01", reviewer: "Fixture", gaps: ["Само за тест"], passingPoints: null,
      sections: [{ durationMinutes: 20, tasks: [
        { type: "MULTIPLE_CHOICE", count: 1, points: 1 },
        { type: "SHORT_RESPONSE", count: 1, points: 2 },
        { type: "EXTENDED_RESPONSE", count: 1, points: 0 },
      ] }],
    },
  } });
  configurationId = configuration.id;
  const exam = await database.exam.create({ data: {
    configurationId, classification: "ORIGINAL", status: "PUBLISHED", title: examTitle, description: "Само тестови данни.",
    questions: { create: questionIds.map((questionId, position) => ({ questionId, position, points: [1, 2, 0][position] ?? 0 })) },
  } });
  examId = exam.id;
});

test.afterAll(async () => {
  await database.attempt.deleteMany({ where: { examId } });
  await database.exam.deleteMany({ where: { id: examId } });
  await database.examConfiguration.deleteMany({ where: { id: configurationId } });
  await database.questionSnapshot.deleteMany({ where: { questionId: { in: questionIds } } });
  await database.question.updateMany({ where: { id: { in: questionIds } }, data: { status: "DRAFT", correctOptionId: null } });
  await database.question.deleteMany({ where: { id: { in: questionIds } } });
  await database.topic.delete({ where: { id: topicId } });
  await database.$disconnect();
});

test("a visitor takes a timed exam, keeps answers across a refresh, submits and reviews an honest result", async ({ page }) => {
  await page.goto(`/matura/${examId}`);
  await expect(page.getByRole("heading", { level: 1, name: examTitle })).toBeVisible();
  await page.getByRole("button", { name: "Започни матурата" }).click();
  await page.getByRole("button", { name: "Да, започни сега" }).click();
  await expect(page).toHaveURL(/\/matura\/opit\/[0-9a-f-]{36}$/);
  const attemptUrl = page.url();

  await expect(page.getByRole("heading", { name: "Задача 1" })).toBeVisible();
  await page.getByText("маса", { exact: true }).click();
  await expect(page.getByText("Всички отговори са запазени")).toBeVisible();
  expect(await seriousAxeViolations(page)).toEqual([]);

  // The step button under the task leads on, beside the navigator.
  await page.getByRole("button", { name: "Следваща задача" }).click();
  await expect(page.getByRole("heading", { name: "Задача 2" })).toBeVisible();
  await page.getByRole("button", { name: "Предишна задача" }).click();
  await expect(page.getByRole("heading", { name: "Задача 1" })).toBeVisible();

  await page.getByRole("button", { name: /^Въпрос 2,/ }).click();
  await expect(page.getByRole("heading", { name: "Задача 2" })).toBeVisible();
  await page.getByRole("textbox").fill("тест");
  await expect(page.getByText(/^Запазено в /)).toBeVisible();

  await page.getByRole("button", { name: /^Въпрос 3,/ }).click();
  await expect(page.getByRole("heading", { name: "Задача 3" })).toBeVisible();
  await page.getByRole("textbox").fill("Моят писмен отговор.");
  await expect(page.getByText(/^Запазено в /)).toBeVisible();
  await page.getByRole("button", { name: /^Въпрос 2,/ }).click();

  // A refresh keeps the saved answer and the position; the server holds both.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Задача 2" })).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveValue("тест");

  // /matura offers the way back to the unfinished exam.
  await page.goto("/matura");
  await page.getByRole("link", { name: "Продължи матурата" }).click();
  await expect(page).toHaveURL(attemptUrl);

  await page.getByRole("button", { name: "Предай матурата" }).click();
  await expect(page.getByRole("region", { name: "Предаване на матурата" })).toBeVisible();
  expect(await seriousAxeViolations(page)).toEqual([]);
  await page.getByRole("region", { name: "Предаване на матурата" }).getByRole("button", { name: "Предай окончателно" }).click();

  await expect(page).toHaveURL(/\/rezultati\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: examTitle })).toBeVisible();
  const summary = page.getByRole("region", { name: "Точки от автоматично проверените задачи" });
  await expect(summary).toContainText("3");
  await expect(summary).toContainText("/ 3");
  // The written task is never scored; it is offered for self-review.
  await expect(page.getByText("За самооценка").first()).toBeVisible();
  await expect(page.getByText("Тестови насоки за самооценка.")).toBeVisible();
  await expect(page.getByText("Моят писмен отговор.")).toBeVisible();
  await expect(page.getByText("Тестово обяснение за избора.")).toBeVisible();
  await expect(page.getByRole("list", { name: "За опита" })).toContainText("3 задачи");
  expect(await seriousAxeViolations(page)).toEqual([]);

  // Filtering the review shows only the written work.
  await page.getByRole("button", { name: /^Писмени/ }).click();
  await expect(page.getByRole("heading", { name: "Задача 3" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Задача 1" })).toHaveCount(0);

  // The finished exam no longer offers to resume, and its page goes to the result.
  await page.goto(attemptUrl);
  await expect(page).toHaveURL(/\/rezultati\//);
});
