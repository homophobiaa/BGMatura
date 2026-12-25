import { expect, test, type Page } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";
import { createTestAdmin } from "../fixtures/admin-session";
import { seriousAxeViolations } from "./support/axe";

/**
 * Accessibility and layout checks for the pages the motion suite (public learning pages) and the exam and practice
 * specs (student flows) do not already scan: search, sign-in, legal and error pages, and the admin screens.
 * Each runs in the desktop, tablet and mobile projects.
 */
const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });

const publicPaths = ["/tarsene", "/tarsene?q=%D0%BF%D0%BE%D0%B4", "/vhod", "/registraciya", "/poveritelnost", "/admin/sign-in"];
const adminPaths = ["/admin", "/admin/learning/author", "/admin/learning/lesson/new", "/admin/questions", "/admin/questions/new", "/admin/exams", "/admin/exams/new"];

async function expectAccessibleLayout(page: Page, path: string) {
  await page.waitForLoadState("networkidle");
  expect(await seriousAxeViolations(page), path).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${path} scrolls sideways`).toBe(0);
}

test.afterAll(async () => database.$disconnect());

// One test for each page, so that the pages are scanned side by side.
for (const path of publicPaths) {
  test(`${decodeURIComponent(path)} has no serious axe problems and no sideways scroll`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expectAccessibleLayout(page, path);
  });
}

test("the not-found page has no serious axe problems and no sideways scroll", async ({ page }) => {
  const missing = await page.goto("/stranica-koyato-ne-sushtestvuva");
  expect(missing?.status()).toBe(404);
  await expectAccessibleLayout(page, "not found");
});

for (const [screen, path] of adminPaths.entries()) {
  test(`${path} has no serious axe problems and no sideways scroll`, async ({ page, context }, testInfo) => {
    const admin = await createTestAdmin(database, `a11y-${screen}-${testInfo.project.name}@example.test`);
    try {
      await context.addCookies(admin.cookies);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      // Without access the visitor is sent to sign-in or told so, and that page would be scanned instead.
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("navigation", { name: "Администрация" })).toBeVisible();
      await expectAccessibleLayout(page, path);
    } finally {
      await admin.cleanup();
    }
  });
}
