import { expect, test } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";
import { generateAdminPassword, setAdminPassword } from "../../src/features/admin/password-accounts";
import { adminTestEnvironment } from "../fixtures/admin-session";

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
const adminEmails = adminTestEnvironment.ADMIN_EMAILS.split(",");

test.afterAll(async () => database.$disconnect());

test("an administrator signs in with email and password, and a wrong password reveals nothing", async ({ page }, testInfo) => {
  const email = `password-${testInfo.project.name}@example.test`;
  const password = generateAdminPassword();
  // All projects run from 127.0.0.1; a distinct client address per project keeps their attempt limits apart.
  const clientIp = { "desktop-chromium": "198.18.10.1", "mobile-chromium": "198.18.10.2", "tablet-chromium": "198.18.10.3" }[testInfo.project.name] ?? "198.18.10.9";
  await page.setExtraHTTPHeaders({ "x-forwarded-for": clientIp });
  await setAdminPassword(database, { email, password, adminEmails });
  try {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/sign-in/);

    await page.getByLabel("Имейл").fill(email);
    await page.getByLabel("Парола").fill("definitely-the-wrong-password");
    await page.getByRole("button", { name: "Вход", exact: true }).click();
    await expect(page.getByText("Грешен имейл или парола.")).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/sign-in/);

    await page.getByLabel("Парола").fill(password);
    await page.getByRole("button", { name: "Вход", exact: true }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Администрация", level: 1 })).toBeVisible();
    const sessionCookie = (await page.context().cookies()).find((cookie) => cookie.name.includes("session_token"));
    expect(sessionCookie?.httpOnly).toBe(true);
  } finally {
    await database.user.deleteMany({ where: { email } });
    await database.rateLimit.deleteMany({ where: { key: { startsWith: `${clientIp}|` } } });
  }
});
