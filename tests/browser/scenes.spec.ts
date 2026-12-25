import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";

import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";

/** The pictures of the works (documentation/FEATURES/work-scenes.md). A new work without its own scene shows a theme. */
const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
const suffix = randomUUID();
const slug = `scene-work-${suffix}`;
const path = `/literatura/${slug}`;

test.beforeAll(async () => {
  const author = await database.author.create({ data: { name: `Автор на рисунка ${suffix}`, slug: `scene-author-${suffix}`, context: "Тестов контекст.", status: "PUBLISHED" } });
  await database.work.create({ data: { title: `Рисунка ${suffix}`, slug, authorId: author.id, genre: "Тестов жанр", summary: "Тестово резюме.", themes: ["Тестова тема"], importantIdeas: ["Тестова идея"], interpretation: "Тестов прочит.", status: "PUBLISHED" } });
});
test.afterAll(async () => {
  await database.work.deleteMany({ where: { slug } });
  await database.author.deleteMany({ where: { slug: `scene-author-${suffix}` } });
  await database.$disconnect();
});

const scene = (page: Page) => page.locator("main article > header [data-scene]");
/** Everything that says how the drawing looks at this moment. */
const pose = (page: Page) => scene(page).locator("svg").evaluate((svg) => [...svg.querySelectorAll("[transform], [d]")].map((part) => `${part.getAttribute("transform")}${part.getAttribute("d")}`).join());

test("a work's picture comes alive, and the visitor can stop it on every page", async ({ page }) => {
  await page.goto(path);
  await expect(scene(page)).toHaveAttribute("aria-hidden", "true");
  await expect(scene(page).locator("svg")).toBeVisible();
  const before = await pose(page);
  await expect.poll(() => pose(page)).not.toBe(before);

  await page.locator("main article > header").getByRole("button", { name: "Спри анимацията на рисунката" }).click();
  await page.waitForTimeout(150);
  const paused = await pose(page);
  await page.waitForTimeout(600);
  expect(await pose(page)).toBe(paused);

  // The choice is remembered.
  await page.goto(`/literatura?q=${suffix}`);
  const play = page.getByRole("button", { name: "Пусни анимацията на рисунката" });
  await expect(play).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-ambient-motion", "paused");
  await play.click();
  await expect(page.locator("html")).not.toHaveAttribute("data-ambient-motion", "paused");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the finished picture stays still and there is nothing to pause", async ({ page }) => {
    await page.goto(path);
    await expect(scene(page).locator("img")).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expect(scene(page).locator("svg")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /анимацията на рисунката/ })).toBeHidden();
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the picture is still there", async ({ page }) => {
    await page.goto(path);
    await expect(scene(page).locator("img")).toBeVisible();
    expect(await scene(page).locator("img").evaluate((image: HTMLImageElement) => image.getAttribute("src"))).toMatch(/^\/scenes\/panorama-theme-.*\.svg$/);
  });
});
