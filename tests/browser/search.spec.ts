import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
const marker = `Търсимо${randomUUID().slice(0, 8)}`;
const slugs = { published: `search-pub-${randomUUID()}`, draft: `search-draft-${randomUUID()}` };

test.beforeAll(async () => {
  await database.author.create({ data: { name: `${marker} Публикуван`, slug: slugs.published, context: "Тестов контекст.", status: "PUBLISHED" } });
  await database.author.create({ data: { name: `${marker} Чернова`, slug: slugs.draft } });
});

test.afterAll(async () => {
  await database.author.deleteMany({ where: { slug: { in: Object.values(slugs) } } });
  await database.$disconnect();
});

async function searchFor(page: Page, query: string) {
  await page.goto("/tarsene");
  await page.getByRole("searchbox", { name: "Какво търсиш?" }).fill(query);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tarsene\?q=/);
}

test("search finds published content only, ignoring case", async ({ page }) => {
  await searchFor(page, marker.toLocaleUpperCase("bg"));
  const results = page.getByRole("region", { name: /Автори/ });
  await expect(results.getByRole("link", { name: new RegExp(`${marker} Публикуван`) })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(`${marker} Чернова`) })).toHaveCount(0);
  await results.getByRole("link").first().click();
  await expect(page).toHaveURL(new RegExp(`/avtori/${slugs.published}$`));
});

test("an unknown query says so and points to the catalogs", async ({ page }) => {
  await searchFor(page, `несъществуващо-${randomUUID().slice(0, 6)}`);
  await expect(page.getByRole("heading", { name: /Няма резултати/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "литературата" })).toHaveAttribute("href", "/literatura");
});

test("search opens over any page, answers while typing, and leads to a result", async ({ page }, info) => {
  await page.goto("/za-proekta");
  const dialog = page.getByRole("dialog", { name: "Търсене" });
  // Repeated, because a shortcut before the page has hydrated does nothing.
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(dialog.getByRole("searchbox")).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/za-proekta$/);

  await page.getByRole("link", { name: "Търсене", exact: true }).click();
  await dialog.getByRole("searchbox").fill(marker);
  const found = dialog.getByRole("link", { name: new RegExp(`${marker} Публикуван`) });
  await expect(found).toBeVisible();
  await expect(dialog.getByRole("link", { name: new RegExp(`${marker} Чернова`) })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), info.project.name).toBeLessThanOrEqual(0);

  await found.click();
  await expect(page).toHaveURL(new RegExp(`/avtori/${slugs.published}$`));
  await expect(dialog).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the search form still works", async ({ page }) => {
    await searchFor(page, marker);
    await expect(page.getByRole("link", { name: new RegExp(`${marker} Публикуван`) })).toBeVisible();
  });
});
