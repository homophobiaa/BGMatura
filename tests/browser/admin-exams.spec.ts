import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";
import { createTestAdmin } from "../fixtures/admin-session";

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
const prefix = `browser-exams-${randomUUID()}`;
const session = `Сесия ${prefix}`;
const title = `${prefix} Пробна матура`;
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let topicId: string;
let choiceId: string;
let shortId: string;

// One allowlisted editor per project, so this file's tests share a worker.
test.describe.configure({ mode: "serial" });

test.beforeAll(async ({}, info) => {
  admin = await createTestAdmin(database, `exams-${info.project.name}@example.test`);
  topicId = (await database.topic.create({ data: { title: `Тестова тема ${prefix}`, slug: prefix, subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED" } })).id;
  const provenance = { create: { origin: "ORIGINAL", editorName: "Тестов редактор", reviewStatus: "REVIEWED", reviewedAt: new Date(), reviewedBy: "fixture" } } as const;
  const choice = await database.question.create({ data: {
    subject: "BULGARIAN_LANGUAGE", type: "MULTIPLE_CHOICE", assessmentMode: "OBJECTIVE", prompt: `${prefix} Коя дума е съществително?`,
    maximumPoints: 1, explanation: "Тестово обяснение.", provenance,
    options: { create: [{ text: "бягам", position: 0 }, { text: "маса", position: 1 }] },
  }, include: { options: true } });
  const correct = choice.options.find(({ text }) => text === "маса");
  if (!correct) throw new Error("Fixture option is missing");
  await database.question.update({ where: { id: choice.id }, data: { correctOptionId: correct.id, status: "PUBLISHED" } });
  choiceId = choice.id;
  shortId = (await database.question.create({ data: {
    subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED", type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE", prompt: `${prefix} Напиши думата.`,
    maximumPoints: 2, explanation: "Тестово обяснение.", acceptedAnswers: ["тест"], provenance,
  } })).id;
  await database.questionTopic.createMany({ data: [choiceId, shortId].map((questionId) => ({ questionId, topicId, subject: "BULGARIAN_LANGUAGE" })) });
  await database.examConfiguration.create({ data: { targetYear: 2096, session, version: 1, verification: "CONDITIONAL", blueprint: {
    formatVersion: 1, sources: ["https://example.test/blueprint.pdf"], checkedOn: "2026-12-01", reviewer: "Тестов рецензент", gaps: [], passingPoints: null,
    sections: [{ durationMinutes: 30, tasks: [{ type: "MULTIPLE_CHOICE", count: 1, points: 1 }, { type: "SHORT_RESPONSE", count: 1, points: 2.5 }] }],
  } } });
});

test.afterAll(async () => {
  const exams = await database.exam.findMany({ where: { title: { startsWith: prefix } }, select: { id: true } });
  await database.attempt.deleteMany({ where: { examId: { in: exams.map(({ id }) => id) } } });
  await database.exam.deleteMany({ where: { title: { startsWith: prefix } } });
  await database.examConfiguration.deleteMany({ where: { session } });
  await database.question.updateMany({ where: { id: { in: [choiceId, shortId] } }, data: { status: "DRAFT", correctOptionId: null } });
  await database.question.deleteMany({ where: { id: { in: [choiceId, shortId] } } });
  await database.topic.delete({ where: { id: topicId } });
  await admin.cleanup();
  await database.$disconnect();
});

async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

test("an editor builds, orders, allocates and publishes a curated exam", async ({ page, context }) => {
  await context.addCookies(admin.cookies);
  await open(page, "/admin");
  await page.getByRole("navigation", { name: "Администрация" }).getByRole("link", { name: "Пробни матури" }).click();
  await expect(page.getByRole("heading", { name: "Пробни матури", level: 1 })).toBeVisible();

  await open(page, "/admin/exams/new");
  await page.getByLabel("Заглавие").fill(title);
  await page.getByLabel("Година, сесия и версия").selectOption({ label: `2096 · ${session} · версия 1` });
  await expect(page.getByText("Вътрешни бележки (не се показват)")).toBeVisible();
  await expect(page.getByText("Проверил: Тестов рецензент")).toBeVisible();

  // The picker searches the bank; adding links the question without copying it.
  await page.getByLabel("Текст на условието").fill(prefix);
  await page.getByRole("button", { name: "Търси" }).click();
  await page.getByRole("button", { name: `Добави: ${prefix} Напиши думата.` }).click();
  await page.getByRole("button", { name: `Добави: ${prefix} Коя дума е съществително?` }).click();
  await expect(page.getByRole("button", { name: `Вече е добавен: ${prefix} Напиши думата.` })).toBeDisabled();
  await expect(page.getByText("(видът не съвпада)")).toHaveCount(2);

  await page.getByRole("button", { name: "Създай чернова" }).click();
  await expect(page.getByText("Черновата е създадена.")).toBeVisible();
  await expect(page.getByText("Преди публикуване довърши:")).toBeVisible();

  // Publication explains each problem next to the field and the question it concerns.
  await page.getByRole("button", { name: "Публикувай" }).click();
  await expect(page.getByText("Добави описание.").first()).toBeVisible();
  await expect(page.getByText("Видът и точките трябва да съвпадат с тази позиция от разпределението.").first()).toBeVisible();

  await page.getByLabel("Описание").fill("Кратка тестова матура.");
  await page.getByRole("button", { name: "Премести въпрос 2 нагоре" }).click();
  await expect(page.getByRole("button", { name: "Премести въпрос 1 надолу" })).toBeFocused();
  await page.getByRole("button", { name: "Попълни точките от разпределението" }).click();
  await expect(page.getByLabel("Точки за въпрос 2")).toHaveValue("2,5");
  await expect(page.getByText("(видът не съвпада)")).toHaveCount(0);
  await page.getByRole("button", { name: "Запази промените" }).click();
  await expect(page.getByText("Промените са запазени.")).toBeVisible();
  await expect(page.getByText("Запазената версия е готова за публикуване.")).toBeVisible();
  await page.getByRole("button", { name: "Публикувай" }).click();
  await expect(page.getByText("Материалът е публикуван")).toBeVisible();

  const exam = await database.exam.findFirstOrThrow({ where: { title }, include: { questions: { orderBy: { position: "asc" } } } });
  expect(exam.status).toBe("PUBLISHED");
  expect(exam.questions.map(({ questionId, points }) => [questionId, points.toNumber()])).toEqual([[choiceId, 1], [shortId, 2.5]]);
  expect(await database.question.count({ where: { prompt: { startsWith: prefix } } })).toBe(2);
});

test("the protected preview walks through the exam without starting an attempt", async ({ page, context }) => {
  await context.addCookies(admin.cookies);
  const exam = await database.exam.findFirstOrThrow({ where: { title } });
  await open(page, `/admin/preview/exam/${exam.id}`);
  await expect(page.getByText("Това не е истински опит")).toBeVisible();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.getByLabel("маса").check();
  await page.getByRole("button", { name: "Покажи ключа" }).click();
  await expect(page.getByText("Верен отговор: маса")).toBeVisible();
  await page.getByRole("button", { name: "Напред" }).click();
  await expect(page.getByRole("heading", { name: "Въпрос 2" })).toBeVisible();
  await page.getByRole("textbox").last().fill("тест");
  expect(await database.attempt.count({ where: { examId: exam.id } })).toBe(0);

  await context.clearCookies();
  await page.goto(`/admin/preview/exam/${exam.id}`);
  await expect(page).toHaveURL(/\/admin\/sign-in/);
});

test("the list keeps its filters and unpublishes after confirmation", async ({ page, context }) => {
  await context.addCookies(admin.cookies);
  await open(page, `/admin/exams?q=${encodeURIComponent(prefix)}&year=2096`);
  await expect(page.getByLabel("Година")).toHaveValue("2096");
  const item = page.getByRole("listitem").filter({ hasText: title });
  await expect(item.getByText("Публикуван", { exact: true })).toBeVisible();
  await item.getByRole("button", { name: `Свали от публикация „${title}“` }).click();
  await item.getByRole("button", { name: "Да, свали" }).click();
  await expect(item.getByText("Матурата е свалена от публикация")).toBeVisible();
  await expect(item.getByText("Чернова", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/year=2096/);
  expect((await database.exam.findFirstOrThrow({ where: { title } })).status).toBe("DRAFT");
});
