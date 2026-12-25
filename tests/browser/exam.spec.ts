import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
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

/** On a narrow screen the list of tasks is closed until its button is pressed. */
async function openTaskList(page: Page) {
  await expect(page.getByRole("heading", { name: /^Задача/ })).toBeVisible();
  const button = page.getByRole("button", { name: /^Задачи/, expanded: false });
  if (await button.isVisible()) await button.click();
}

async function goToTask(page: Page, number: number) {
  await openTaskList(page);
  await page.getByRole("button", { name: new RegExp(`^Задача ${number},`) }).click();
}

test("a visitor takes a timed exam, keeps answers across a refresh, submits and reviews an honest result", async ({ page }) => {
  await page.goto(`/matura/${examId}`);
  await expect(page.getByRole("heading", { level: 1, name: examTitle })).toBeVisible();
  // Time, tasks, points and the start fit on the first screen; an exam with fewer than three parts says so (#302).
  for (const fact of ["20 мин", "Задачи", "Точки"]) await expect(page.getByText(fact, { exact: true })).toBeInViewport();
  await expect(page.getByText("само част от матурата")).toBeVisible();
  await expect(page.getByRole("button", { name: "Започни матурата" })).toBeInViewport();
  await page.getByRole("button", { name: "Започни матурата" }).click();
  await page.getByRole("button", { name: "Да, започни сега" }).click();
  await expect(page).toHaveURL(/\/matura\/opit\/[0-9a-f-]{36}$/);
  const attemptUrl = page.url();

  await expect(page.getByRole("heading", { name: "Задача 1" })).toBeVisible();
  await page.getByText("маса", { exact: true }).click();
  await expect(page.getByText("Всички отговори са запазени")).toBeVisible();
  // After a navigation inside the site the title arrives about half a second after the content.
  await expect(page).toHaveTitle("Пробна матура — BG Matura");
  expect(await seriousAxeViolations(page)).toEqual([]);

  // The step button under the task leads on, beside the navigator.
  await page.getByRole("button", { name: "Следваща задача" }).click();
  await expect(page.getByRole("heading", { name: "Задача 2" })).toBeVisible();
  await page.getByRole("button", { name: "Предишна задача" }).click();
  await expect(page.getByRole("heading", { name: "Задача 1" })).toBeVisible();

  await goToTask(page, 2);
  await expect(page.getByRole("heading", { name: "Задача 2" })).toBeVisible();
  await page.getByRole("textbox").fill("тест");
  await expect(page.getByText(/^Запазено в /)).toBeVisible();

  await goToTask(page, 3);
  await expect(page.getByRole("heading", { name: "Задача 3" })).toBeVisible();
  await page.getByRole("textbox").fill("Моят писмен отговор.");
  await expect(page.getByText(/^Запазено в /)).toBeVisible();
  await goToTask(page, 2);

  // A refresh keeps the saved answer and the position; the server holds both.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Задача 2" })).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveValue("тест");

  // /matura offers the way back to the unfinished exam.
  await page.goto("/matura");
  await page.getByRole("link", { name: "Продължи матурата" }).click();
  await expect(page).toHaveURL(attemptUrl);

  await openTaskList(page);
  await page.getByRole("button", { name: "Предай матурата" }).click();
  await expect(page.getByRole("region", { name: "Предаване на матурата" })).toBeVisible();
  expect(await seriousAxeViolations(page)).toEqual([]);
  await page.getByRole("region", { name: "Предаване на матурата" }).getByRole("button", { name: "Предай окончателно" }).click();

  await expect(page).toHaveURL(/\/rezultati\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1, name: examTitle })).toBeVisible();
  const summary = page.getByRole("region", { name: "Точки от автоматично проверените задачи" });
  await expect(summary).toContainText("3");
  await expect(summary).toContainText("/ 3");
  // The score counts up in a drawing over the number: the text itself is the score at once, and is never read twice.
  const score = summary.locator(".count-up");
  await expect(score).toHaveText("3");
  expect(await score.evaluate((element) => getComputedStyle(element, "::after").content)).toContain('/ ""');
  // The box of a task opens its review below.
  await page.getByRole("link", { name: "Задача 1, вярно" }).click();
  await expect(page.getByText("Тестово обяснение за избора.")).toBeInViewport();
  // The written task is never scored; it is offered for self-review.
  await page.getByRole("link", { name: "Задача 3, за самооценка" }).click();
  await expect(page.getByText("За самооценка").first()).toBeVisible();
  await expect(page.getByText("Тестови насоки за самооценка.")).toBeVisible();
  await expect(page.getByText("Моят писмен отговор.")).toBeVisible();
  await expect(page.getByText("Тестово обяснение за избора.")).toBeVisible();
  await expect(page.getByRole("list", { name: "За опита" })).toContainText("3 задачи");
  await expect(page).toHaveTitle("Резултат — BG Matura");
  expect(await seriousAxeViolations(page)).toEqual([]);

  // Results by topic count the two checked tasks, and with nothing wrong there is nothing to advise.
  await expect(page.getByRole("region", { name: "Резултат по теми" })).toContainText("2 от 2 верни");
  await expect(page.getByRole("heading", { name: "Какво да учиш сега" })).toHaveCount(0);

  // Filtering the review shows only the written work.
  await page.getByRole("button", { name: /^Писмени/ }).click();
  await expect(page.getByRole("heading", { name: "Задача 3" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Задача 1" })).toHaveCount(0);

  // The finished exam no longer offers to resume, and its page goes to the result.
  await page.goto(attemptUrl);
  await expect(page).toHaveURL(/\/rezultati\//);
});

async function startAttempt(page: Page) {
  await page.goto(`/matura/${examId}`);
  await page.getByRole("button", { name: "Започни матурата" }).click();
  await page.getByRole("button", { name: "Да, започни сега" }).click();
  await expect(page).toHaveURL(/\/matura\/opit\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Задача 1" })).toBeVisible();
  const attemptId = page.url().split("/").pop();
  if (!attemptId) throw new Error("Attempt id is missing from the address");
  return attemptId;
}

test("on a phone the list of tasks opens over the task and leads to the next one without an answer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await startAttempt(page);
  await expect(page.getByRole("navigation", { name: "Всички задачи" })).toBeHidden();
  await page.getByText("маса", { exact: true }).click();
  await page.getByRole("button", { name: /^Задачи/ }).click();
  await expect(page.getByRole("button", { name: "Задача 1, с отговор" })).toBeVisible();
  expect(await seriousAxeViolations(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Всички задачи" })).toBeHidden();
  await page.getByRole("button", { name: /^Задачи/ }).click();
  await page.getByRole("button", { name: "Към следващата без отговор" }).click();
  await expect(page.getByRole("heading", { name: "Задача 2" })).toBeFocused();
  await openTaskList(page);
  await page.getByRole("button", { name: "Предай матурата" }).click();
  // The heading of the review stands below the sticky bar, not under it.
  const bar = await page.locator(".exam-bar").boundingBox();
  await expect.poll(async () => (await page.getByRole("heading", { name: "Преглед преди предаване" }).boundingBox())?.y ?? 0).toBeGreaterThan(bar?.height ?? 0);
  await expect(page.getByRole("navigation", { name: "Всички задачи" })).toBeHidden();
});

const secrets = ["Тестово обяснение", "Тестови насоки", "correctOptionId", "acceptedAnswers", "\"evaluation\"", "\"feedback\""];

test("a failed save and a failed submission are retried without losing work, a repeated submission changes nothing, and no key reaches the page first", async ({ page, baseURL }) => {
  if (!baseURL) throw new Error("Browser test server origin is missing");
  const activeBodies: string[] = [];
  page.on("response", (response) => {
    if (response.url().includes("/api/attempts/") && !response.url().endsWith("/api/attempts")) {
      void response.text().then((body) => { if (!body.includes("\"state\":\"SUBMITTED\"")) activeBodies.push(body); }, () => undefined);
    }
  });
  let failNextSave = true;
  let failNextFinish = true;
  await page.route("**/api/attempts/*", async (route) => {
    const body = route.request().postData() ?? "";
    if (failNextSave && body.includes("\"operation\":\"save\"")) { failNextSave = false; await route.abort("failed"); return; }
    if (failNextFinish && body.includes("\"operation\":\"finish\"")) {
      failNextFinish = false;
      await route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "internal", message: "Операцията не бе изпълнена. Опитай отново." }) });
      return;
    }
    await route.continue();
  });

  const attemptId = await startAttempt(page);

  // The first save never reaches the server: the choice stays selected and can be sent again.
  await page.getByText("маса", { exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Текстът ти остава тук." })).toBeVisible();
  await page.getByRole("button", { name: "Опитай пак" }).click();
  await expect(page.getByText("Всички отговори са запазени")).toBeVisible();

  await goToTask(page, 2);
  await page.getByRole("textbox").fill("тест");
  await expect(page.getByText(/^Запазено в /)).toBeVisible();

  // Before submitting, neither the page nor any attempt response carries an answer key or guidance.
  const html = await page.content();
  for (const secret of secrets) {
    expect(html).not.toContain(secret);
    for (const body of activeBodies) expect(body).not.toContain(secret);
  }
  expect(activeBodies.length).toBeGreaterThan(0);

  // The first submission fails; the answers are kept and a retry submits them.
  await openTaskList(page);
  await page.getByRole("button", { name: "Предай матурата" }).click();
  const review = page.getByRole("region", { name: "Предаване на матурата" });
  await review.getByRole("button", { name: "Предай окончателно" }).click();
  await expect(review.getByText("Отговорите ти са запазени", { exact: false }).first()).toBeVisible();
  expect((await database.attempt.findUniqueOrThrow({ where: { id: attemptId } })).state).toBe("ACTIVE");
  await review.getByRole("button", { name: "Опитай отново" }).click();
  await expect(page).toHaveURL(new RegExp(`/rezultati/${attemptId}$`));
  await expect(page.getByRole("region", { name: "Точки от автоматично проверените задачи" })).toContainText("/ 3");

  // Late duplicate submissions from the same browser return the one stored result.
  const stored = await database.attempt.findUniqueOrThrow({ where: { id: attemptId } });
  const repeats = await Promise.all([1, 2].map(() => page.request.post(`/api/attempts/${attemptId}`, {
    headers: { Origin: baseURL }, data: { operation: "finish" },
  })));
  for (const repeat of repeats) {
    expect(repeat.status()).toBe(200);
    expect(await repeat.json()).toMatchObject({ state: "SUBMITTED", result: stored.result, completedAt: stored.completedAt?.toISOString() });
  }
  expect(await database.attempt.findUniqueOrThrow({ where: { id: attemptId } })).toMatchObject({ state: "SUBMITTED", completedAt: stored.completedAt, result: stored.result });
});

test("an exam left open past its deadline is finished with the saved answers when the student returns", async ({ page }) => {
  const attemptId = await startAttempt(page);
  await goToTask(page, 2);
  await page.getByRole("textbox").fill("тест");
  await expect(page.getByText(/^Запазено в /)).toBeVisible();
  await page.goto("/matura");

  // The time runs out while no page of the exam is open.
  await database.$executeRaw`
    UPDATE "Attempt" SET "startedAt" = clock_timestamp() - INTERVAL '20 minutes', "deadline" = clock_timestamp() - INTERVAL '1 second'
    WHERE "id" = ${attemptId}::uuid
  `;
  await page.goto(`/matura/opit/${attemptId}`);
  await expect(page).toHaveURL(new RegExp(`/rezultati/${attemptId}$`));
  await expect(page.getByText("Отчетени са последните запазени отговори.", { exact: false })).toBeVisible();
  const summary = page.getByRole("region", { name: "Точки от автоматично проверените задачи" });
  await expect(summary).toContainText("2");
  await expect(summary).toContainText("/ 3");
  const record = await database.attempt.findUniqueOrThrow({ where: { id: attemptId } });
  expect(record.state).toBe("EXPIRED");
  expect(record.completedAt).toEqual(record.deadline);
});
