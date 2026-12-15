import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
const suffix = randomUUID();
const authorName = `Хронологичен автор ${suffix}`;
const titles = { early: `Ранна творба ${suffix}`, late: `Късна творба ${suffix}`, undated: `Без година ${suffix}` };

test.beforeAll(async () => {
  const author = await database.author.create({ data: {
    name: authorName, slug: `timeline-author-${suffix}`, context: "Тестов контекст.", status: "PUBLISHED", birthYear: 1850, deathYear: 1921,
  } });
  for (const [key, year] of [["late", 1907], ["early", 1876], ["undated", null]] as const) {
    await database.work.create({ data: {
      title: titles[key], slug: `timeline-${key}-${suffix}`, authorId: author.id, genre: "разказ", summary: "Резюме.", status: "PUBLISHED", year,
    } });
  }
});

test.afterAll(async () => {
  await database.work.deleteMany({ where: { slug: { endsWith: suffix } } });
  await database.author.deleteMany({ where: { slug: `timeline-author-${suffix}` } });
  await database.$disconnect();
});

async function checkTimeline(page: Page) {
  await page.goto("/avtori?izgled=hronologiya");
  await expect(page.getByRole("link", { name: "Хронология" })).toHaveAttribute("aria-current", "page");
  const timeline = page.getByRole("list", { name: "Произведения по години" });
  const early = timeline.getByRole("link", { name: titles.early });
  const late = timeline.getByRole("link", { name: titles.late });
  await expect(early).toBeVisible();
  await expect(late).toBeVisible();
  // Time order in the document, not only on screen.
  const order = await timeline.getByRole("link").evaluateAll((links) => links.map((link) => link.textContent));
  expect(order.indexOf(titles.early)).toBeLessThan(order.indexOf(titles.late));
  await expect(timeline.getByRole("heading", { name: "1870-те" })).toBeVisible();
  await expect(timeline.getByText("(1850–1921)").first()).toBeVisible();
  // A work without a reviewed year is counted, never placed on a guessed date.
  await expect(timeline.getByRole("link", { name: titles.undated })).toHaveCount(0);
  await expect(page.getByText(/нямат? проверена година/)).toBeVisible();
}

test("the timeline lists dated works in time order with the author's lifespan", async ({ page }) => {
  await checkTimeline(page);
  await page.getByRole("list", { name: "Произведения по години" }).getByRole("link", { name: titles.early }).click();
  await expect(page).toHaveURL(new RegExp(`/literatura/timeline-early-${suffix}$`));
  await expect(page.locator("time", { hasText: "1876" })).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the timeline is complete and readable", async ({ page }) => {
    await checkTimeline(page);
  });
});
