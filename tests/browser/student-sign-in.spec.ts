import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";
import { createTestStudent } from "../fixtures/admin-session";

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });

/** Opens the menu behind the student's name, waiting for the header to learn about the account first. */
async function openAccountControls(page: Page) {
  const profile = page.locator('button[aria-controls="account-menu"]');
  await expect(async () => {
    if ((await profile.getAttribute("aria-expanded")) !== "true") await profile.click();
    await expect(profile).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
}

test.afterAll(async () => { await database.$disconnect(); });

test("the sign-in page explains the account honestly and offers Google, and registration leads to it", async ({ page }) => {
  await page.goto("/vhod");
  await expect(page.getByRole("heading", { name: "Вход и регистрация", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Вход или регистрация с Google" })).toBeVisible();
  await expect(page.getByText("Не ти трябва профил, за да учиш")).toBeVisible();

  await page.goto("/registraciya?next=/uchi");
  await expect(page).toHaveURL(/\/vhod\?next=%2Fuchi$/);
});

test("a header link leads anonymous visitors to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Вход", exact: true }).first()).toBeVisible();
});

test("a signed-in student sees their name and can sign out from the header", async ({ page, context }, info) => {
  const student = await createTestStudent(database, `student-${info.project.name}-${randomUUID()}@example.test`);

  try {
    await context.addCookies(student.cookies);
    await page.goto("/vhod?next=https://evil.example");
    await expect(page.getByText("Вече си влязъл")).toBeVisible();
    // An outside address in `next` is ignored, so the way on leads home.
    await expect(page.getByRole("link", { name: "Продължи" })).toHaveAttribute("href", "/");

    await page.goto("/");
    await openAccountControls(page);
    const signOut = page.getByRole("button", { name: "Изход" }).first();
    await expect(signOut).toBeVisible();
    await expect(page.getByRole("link", { name: /Админ панел/ })).toHaveCount(0);

    await signOut.click();
    await expect(page.getByRole("link", { name: "Вход", exact: true })).toBeVisible();
  } finally {
    await student.cleanup();
  }
});

test("the privacy notice is linked from the footer and the sign-in page", async ({ page }) => {
  await page.goto("/vhod");
  await expect(page.getByRole("link", { name: "известието за поверителност" })).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Поверителност" }).click();
  await expect(page).toHaveURL(/\/poveritelnost$/);
  await expect(page.getByRole("heading", { name: "Поверителност", level: 1 })).toBeVisible();
  await expect(page.getByText("Профил могат да правят ученици на 14 или повече години")).toBeVisible();
});

test("the profile page needs sign-in, and a student can delete the profile after confirming", async ({ page, context }, info) => {
  await page.goto("/profil");
  await expect(page).toHaveURL(/\/vhod\?next=\/profil$/);

  const student = await createTestStudent(database, `student-${info.project.name}-${randomUUID()}@example.test`);
  try {
    await context.addCookies(student.cookies);
    await page.goto("/profil");
    await expect(page.getByRole("heading", { name: "Моят профил", level: 1 })).toBeVisible();

    await page.getByRole("button", { name: "Изтрий профила и данните ми" }).click();
    await expect(page.getByText("Сигурен ли си?")).toBeVisible();
    await page.getByRole("button", { name: "Отказ" }).click();
    await expect(page.getByText("Сигурен ли си?")).toHaveCount(0);

    await page.getByRole("button", { name: "Изтрий профила и данните ми" }).click();
    await page.getByRole("button", { name: "Да, изтрий всичко" }).click();
    await expect(page).toHaveURL(/\/\?profil=izbrisan$/);
    expect(await database.user.count({ where: { id: student.user.id } })).toBe(0);

    await page.goto("/profil");
    await expect(page).toHaveURL(/\/vhod\?next=\/profil$/);
  } finally {
    await student.cleanup().catch(() => undefined);
  }
});

test("the history page needs sign-in, shows an honest empty state and never opens a missing entry", async ({ page, context }, info) => {
  await page.goto("/istoriya");
  await expect(page).toHaveURL(/\/vhod\?next=\/istoriya$/);

  const student = await createTestStudent(database, `student-${info.project.name}-${randomUUID()}@example.test`);
  try {
    await context.addCookies(student.cookies);
    await page.goto("/");
    await openAccountControls(page);
    await page.getByRole("link", { name: "Моята история" }).first().click();
    await expect(page).toHaveURL(/\/istoriya$/);
    await expect(page.getByRole("heading", { name: "Моята история", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Още няма запазени резултати" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Започни упражнение" })).toBeVisible();

    await page.goto(`/istoriya/${randomUUID()}`);
    await expect(page.getByRole("heading", { name: "Страницата не е намерена" })).toBeVisible();
  } finally {
    await student.cleanup().catch(() => undefined);
  }
});
