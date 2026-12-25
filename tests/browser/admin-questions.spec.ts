import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import sharp from "sharp";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";
import { createTestAdmin } from "../fixtures/admin-session";

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
const prefix = `browser-questions-${randomUUID()}`;
const topicTitle = `Тестова тема ${prefix}`;
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let topicId: string;

// One allowlisted editor per project, so this file's tests share a worker.
test.describe.configure({ mode: "serial" });

test.beforeAll(async ({}, info) => {
  admin = await createTestAdmin(database, `questions-${info.project.name}@example.test`);
  topicId = (await database.topic.create({ data: { title: topicTitle, slug: prefix, subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED" } })).id;
});

test.afterAll(async () => {
  const questions = await database.question.findMany({ where: { prompt: { startsWith: prefix } }, select: { id: true } });
  const ids = questions.map(({ id }) => id);
  await database.attempt.deleteMany({ where: { topicId } });
  await database.questionSnapshot.deleteMany({ where: { questionId: { in: ids } } });
  await database.question.updateMany({ where: { id: { in: ids } }, data: { status: "DRAFT", correctOptionId: null } });
  await database.question.deleteMany({ where: { id: { in: ids } } });
  await database.contentImage.deleteMany({ where: { credit: { startsWith: prefix } } });
  await database.topic.delete({ where: { id: topicId } });
  await admin.cleanup();
  await database.$disconnect();
});

async function openForm(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function fillReview(page: Page) {
  await page.getByLabel("Редактор", { exact: true }).fill("Тестов редактор");
  await page.getByLabel("Преглед", { exact: true }).selectOption("REVIEWED");
}

test("an editor builds a multiple-choice question, fixes publication problems, and previews the key", async ({ page, context }) => {
  await context.addCookies(admin.cookies);
  await openForm(page, "/admin/questions/new");
  await page.getByLabel("Условие").fill(`${prefix} Коя дума е съществително?`);
  for (let index = 0; index < 3; index++) await page.getByRole("button", { name: "+ Добави отговор" }).click();
  await page.getByPlaceholder("Отговор 1").fill("бягам");
  await page.getByPlaceholder("Отговор 2").fill("маса");
  await page.getByPlaceholder("Отговор 3").fill("бързо");
  await page.getByRole("button", { name: "Създай чернова" }).click();
  await expect(page.getByText("Черновата е създадена.")).toBeVisible();

  // Publication explains each missing part next to its field.
  await page.getByRole("button", { name: "Публикувай" }).click();
  await expect(page.getByText("Отбележи верния отговор.")).toBeVisible();
  await expect(page.getByText("Свържи въпроса с поне една тема.")).toBeVisible();
  await expect(page.getByText("Добави обяснението, което ученикът вижда след отговора.")).toBeVisible();

  // The key follows its option when options are reordered.
  await page.getByRole("radio", { name: "Верен отговор" }).nth(1).check();
  await page.getByRole("button", { name: "Премести отговор 2 нагоре" }).click();
  await page.getByLabel("Обяснение").fill("Тестово обяснение.");
  await page.getByLabel(topicTitle).check();
  await fillReview(page);
  await page.getByRole("button", { name: "Запази промените" }).click();
  await expect(page.getByText("Промените са запазени.")).toBeVisible();
  await page.getByRole("button", { name: "Публикувай" }).click();
  await expect(page.getByText("Материалът е публикуван")).toBeVisible();

  const saved = await database.question.findFirstOrThrow({ where: { prompt: `${prefix} Коя дума е съществително?` }, include: { options: { orderBy: { position: "asc" } } } });
  expect(saved.options.map(({ text }) => text)).toEqual(["маса", "бягам", "бързо"]);
  expect(saved.correctOptionId).toBe(saved.options[0]?.id);

  await openForm(page, `/admin/preview/question/${saved.id}`);
  await expect(page.getByText("Верен отговор: маса")).toBeVisible();
  await page.getByLabel("бягам").check();
  await page.getByRole("button", { name: "Покажи обратната връзка" }).click();
  await expect(page.getByText("Грешно")).toBeVisible();
  await expect(page.getByText("Тестово обяснение.")).toBeVisible();

  await openForm(page, `/admin/questions?type=MULTIPLE_CHOICE&topic=${topicId}&status=PUBLISHED`);
  await expect(page.getByText(`${prefix} Коя дума е съществително?`)).toBeVisible();
  await expect(page.getByLabel("Вид")).toHaveValue("MULTIPLE_CHOICE");
});

test("the same published bank record powers anonymous practice with its points and explanation", async ({ browser }) => {
  const question = await database.question.findFirstOrThrow({ where: { prompt: `${prefix} Коя дума е съществително?`, status: "PUBLISHED" } });
  // A fresh browser with no session: practice never needs an account.
  const visitor = await browser.newContext();
  const page = await visitor.newPage();
  try {
    await page.goto("/testove");
    await page.waitForLoadState("networkidle");
    const card = page.locator(`#tema-${topicId}`);
    await expect(card.getByRole("heading", { name: topicTitle })).toBeVisible();
    await card.getByRole("button", { name: "Започни упражнение" }).click();
    await expect(page).toHaveURL(new RegExp(`/testove/${topicId}/[0-9a-f-]{36}$`));
    await expect(page.getByText(`${prefix} Коя дума е съществително?`)).toBeVisible();
    // Nothing of the key is on the page before answering.
    expect(await page.content()).not.toContain("Тестово обяснение.");
    await page.getByLabel("маса").check();
    await page.getByRole("button", { name: "Провери отговора" }).click();
    await expect(page.locator("p[data-feedback-marker]", { hasText: "Вярно" }).getByText("1 от 1 т.")).toBeVisible();
    await expect(page.getByText("Тестово обяснение.")).toBeVisible();

    const attemptId = page.url().split("/").pop() ?? "";
    const attempt = await database.attempt.findUniqueOrThrow({ where: { id: attemptId }, include: { questions: { include: { snapshot: true } } } });
    expect(attempt.userId).toBeNull();
    expect(attempt.questions.map(({ questionId }) => questionId)).toEqual([question.id]);
    expect(attempt.questions[0]?.snapshot.questionId).toBe(question.id);
  } finally {
    await visitor.close();
  }
});

test("an editor adds an image whose credit stays hidden until the answer", async ({ page, context }) => {
  await context.addCookies(admin.cookies);
  await openForm(page, "/admin/questions/new");
  await page.getByLabel("Вид въпрос").selectOption("SHORT_RESPONSE");
  await page.getByLabel("Условие").fill(`${prefix} Какво е на картината?`);
  await page.getByLabel("Приемливи отговори").fill("тест");

  // A file that is not an image is refused next to its field.
  const file = page.getByLabel("Файл", { exact: true });
  await file.setInputFiles({ name: "picture.png", mimeType: "image/png", buffer: Buffer.from("not an image") });
  await page.getByLabel("Описание на изображението").fill("Тестова картина");
  await page.getByLabel("Автор и източник на изображението").fill(`${prefix} автор`);
  await page.getByLabel("Лиценз", { exact: true }).fill("CC0");
  await page.getByRole("button", { name: "Качи изображението" }).click();
  await expect(page.getByText("Използвай изображение във формат PNG, JPEG или WebP.")).toBeVisible();

  const picture = await sharp({ create: { width: 800, height: 400, channels: 3, background: "#884422" } }).png().toBuffer();
  await file.setInputFiles({ name: "picture.png", mimeType: "image/png", buffer: picture });
  await page.getByRole("button", { name: "Качи изображението" }).click();
  await expect(page.getByRole("button", { name: "Премахни изображението" })).toBeVisible();
  await page.getByRole("button", { name: "Създай чернова" }).click();
  await expect(page.getByText("Черновата е създадена.")).toBeVisible();

  const { id } = await database.question.findFirstOrThrow({ where: { prompt: `${prefix} Какво е на картината?` } });
  await openForm(page, `/admin/preview/question/${id}`);
  const image = page.getByRole("img", { name: "Тестова картина" });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBe(800);
  await expect(page.getByText(`${prefix} автор`)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole("button", { name: "Увеличи" }).click();
  const enlarged = page.getByRole("dialog", { name: "Увеличено изображение" });
  await expect(enlarged.getByRole("img", { name: "Тестова картина" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(enlarged).toBeHidden();

  await page.getByRole("button", { name: "Покажи обратната връзка" }).click();
  await expect(page.getByText(`Изображение: ${prefix} автор · CC0`)).toBeVisible();
});

test("an editor creates short-answer and self-review questions with the right controls", async ({ page, context }) => {
  await context.addCookies(admin.cookies);
  await openForm(page, "/admin/questions/new");
  await page.getByLabel("Вид въпрос").selectOption("SHORT_RESPONSE");
  await page.getByLabel("Условие").fill(`${prefix} Напиши „тест“.`);
  await page.getByLabel("Приемливи отговори").fill("тест\nТест");
  await page.getByLabel("Точки").fill("1,5");
  await page.getByRole("button", { name: "Създай чернова" }).click();
  await expect(page.getByText("Черновата е създадена.")).toBeVisible();
  const short = await database.question.findFirstOrThrow({ where: { prompt: `${prefix} Напиши „тест“.` } });
  expect(short.acceptedAnswers).toEqual(["тест", "Тест"]);
  expect(short.maximumPoints?.toNumber()).toBe(1.5);
  expect(short.caseSensitive).toBe(false);

  // The case setting survives saving and is shown with the key.
  const caseSetting = page.getByLabel("Различавай главни и малки букви");
  await caseSetting.check();
  await page.getByRole("button", { name: "Запази промените" }).click();
  await expect(page.getByText("Промените са запазени.")).toBeVisible();
  await openForm(page, `/admin/questions/${short.id}`);
  await expect(caseSetting).toBeChecked();
  await openForm(page, `/admin/preview/question/${short.id}`);
  await expect(page.getByText("различават се главни и малки букви")).toBeVisible();

  // Asking for a revision needs a note, and both survive saving.
  await openForm(page, `/admin/questions/${short.id}`);
  await page.getByLabel("Преглед", { exact: true }).selectOption("NEEDS_REVISION");
  await page.getByRole("button", { name: "Запази промените" }).click();
  await expect(page.getByText("Опиши в бележките какво да се преработи.")).toBeVisible();
  await page.getByLabel("Бележки от прегледа").fill("Условието е неясно.");
  await page.getByRole("button", { name: "Запази промените" }).click();
  await expect(page.getByText("Промените са запазени.")).toBeVisible();
  await openForm(page, `/admin/questions/${short.id}`);
  await expect(page.getByLabel("Преглед", { exact: true })).toHaveValue("NEEDS_REVISION");
  await expect(page.getByLabel("Бележки от прегледа")).toHaveValue("Условието е неясно.");

  await openForm(page, "/admin/questions/new");
  await page.getByLabel("Вид въпрос").selectOption("ARGUMENTATIVE_WRITING");
  await expect(page.getByLabel("Оценяване")).toHaveValue("SELF_REVIEW");
  await expect(page.getByLabel("Точки")).toHaveCount(0);
  await page.getByLabel("Условие").fill(`${prefix} Напиши есе.`);
  await page.getByLabel("Насоки за самооценка").fill("Тестови насоки.");
  await page.getByRole("button", { name: "+ Добави критерий" }).click();
  await page.getByLabel("Критерий 1", { exact: true }).fill("Ясна теза");
  await page.getByLabel("Точки (ориентир)").fill("4");
  await page.getByRole("button", { name: "Създай чернова" }).click();
  await expect(page.getByText("Черновата е създадена.")).toBeVisible();
  const essay = await database.question.findFirstOrThrow({ where: { prompt: `${prefix} Напиши есе.` } });
  expect(essay).toMatchObject({ assessmentMode: "SELF_REVIEW", maximumPoints: null, referenceGuidance: "Тестови насоки." });
  expect(essay.rubric).toEqual([expect.objectContaining({ description: "Ясна теза", indicativePoints: 4 })]);
});
