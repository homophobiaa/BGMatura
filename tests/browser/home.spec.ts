import { expect, test } from "@playwright/test";

test("public introduction is readable without registration", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "bg");
  await expect(page).toHaveTitle("BG Matura — подготовка за ДЗИ по БЕЛ");
  await expect(page.getByRole("heading", { name: /Учи с разбиране/ })).toBeVisible();
  await expect(page.getByText(/Платформата е в разработка/)).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    width: window.innerWidth,
    contentWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.contentWidth).toBeLessThanOrEqual(dimensions.width);
});

const sectionHeadings = [
  "Откъде да започнеш",
  "Всичко за матурата на едно място",
  "Четири стъпки до спокойна матура",
  "Започни безплатно, без регистрация.",
];

/** Opacity of the element times that of every ancestor: what the reader actually sees. */
function seenOpacity(element: Element) {
  let opacity = 1;
  for (let node: Element | null = element; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
  return opacity;
}

test.describe("homepage without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // React streams a Suspense boundary out of line, to be revealed by a script, once the page grows
  // past its chunk size. A loading boundary above the homepage would hide it without JavaScript.
  test("shows the hero, every section, and the call to action", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /Учи с разбиране/ })).toBeVisible();
    for (const name of sectionHeadings) await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    await expect(page.getByRole("link", { name: /Избери какво да учиш/ }).first()).toBeVisible();
  });
});

test.describe("homepage with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("settles into a still page with every section readable", async ({ page }) => {
    await page.goto("/");
    // Entrances become a fade of `base` (200 ms); after that nothing may run.
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0);
    for (const name of sectionHeadings) {
      const heading = page.getByRole("heading", { level: 2, name });
      await heading.scrollIntoViewIfNeeded();
      expect(await heading.evaluate(seenOpacity)).toBe(1);
    }
    // The demo clock does not run with reduced motion.
    const clock = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Цял вариант с часовник" }) }).locator("time");
    const shown = await clock.textContent();
    await page.waitForTimeout(1500);
    await expect(clock).toHaveText(shown ?? "");
  });
});

test("the learning hub's link lands on how it works", async ({ page }) => {
  await page.goto("/uchi");
  await page.getByRole("link", { name: /Виж как работи/ }).click();
  await expect(page).toHaveURL(/\/#kak-raboti$/);
  await expect(page.getByRole("heading", { name: "Четири стъпки до спокойна матура" })).toBeInViewport();
  await expect.poll(() => page.getByRole("heading", { name: "Четири стъпки до спокойна матура" }).evaluate(seenOpacity)).toBeGreaterThan(0.95);
});

test("missing public content returns HTTP 404", async ({ page }) => {
  const response = await page.goto("/content-that-does-not-exist");
  expect(response?.status()).toBe(404);
});

test("the logo files are linked and load", async ({ page, request }) => {
  await page.goto("/");
  const addresses = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"], meta[property="og:image"]')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute("href") ?? element.getAttribute("content") ?? ""));
  expect(addresses).toHaveLength(4);
  for (const address of addresses) {
    // The share image has a full address; ask this server for the same path.
    const { pathname, search } = new URL(address, page.url());
    expect((await request.get(`${pathname}${search}`)).ok(), address).toBe(true);
  }
});
