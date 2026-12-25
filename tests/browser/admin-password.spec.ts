import { expect, test } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { assertTestDatabaseUrl } from "../../scripts/database-target";
import { PrismaClient } from "../../src/generated/prisma/client";
import { generateAdminPassword, setAdminPassword } from "../../src/features/admin/password-accounts";
import { adminTestEnvironment } from "../fixtures/admin-session";

const database = new PrismaClient({ adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl(process.env.DATABASE_URL ?? "") }) });
const adminEmails = adminTestEnvironment.ADMIN_EMAILS.split(",");

test.afterAll(async () => database.$disconnect());

test("an administrator signs in with email and password, and a wrong password reveals nothing", async ({ page }) => {
  const email = "password-desktop-chromium@example.test";
  const password = generateAdminPassword();
  // An address of its own keeps this test's attempt limit apart from the other specs', which all come from 127.0.0.1.
  const clientIp = "198.18.10.1";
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
