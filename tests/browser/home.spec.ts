import { expect, test } from "@playwright/test";

test("public introduction is readable without registration", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "bg");
  await expect(page).toHaveTitle("BG Matura — подготовка за ДЗИ по БЕЛ");
  await expect(page.getByRole("heading", { name: "Влез в света на творбите" })).toBeVisible();
  await expect(page.getByText(/Платформата е в разработка/)).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    width: window.innerWidth,
    contentWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.contentWidth).toBeLessThanOrEqual(dimensions.width);
});

// The works and the question depend on what is published; the mock exam is always there.
const sectionHeadings = [/Пробна матура\s+като истинската/];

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
    await expect(page.getByRole("heading", { level: 1, name: "Влез в света на творбите" })).toBeVisible();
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
  });
});

test("a visitor answers a real question on the home page", async ({ page }) => {
  const section = page.getByRole("region", { name: "Опитай един въпрос" });
  await page.goto("/");
  test.skip(await section.count() === 0, "No suitable question is published in this database.");
  // The page may offer another test's question, which that test deletes when it ends: then start over with a new one.
  await expect(async () => {
    await page.goto("/");
    await section.getByRole("radio").first().check({ force: true });
    await section.getByRole("button", { name: "Провери отговора" }).click();
    await expect(section.locator("p[data-feedback-marker]")).toBeFocused({ timeout: 4000 });
  }).toPass({ timeout: 20_000 });
  await expect(section.locator("p[data-feedback-marker]")).toHaveText(/^(Вярно|Грешно)$/);
  await expect(section.getByRole("button", { name: "Още въпроси" })).toBeVisible();
});

test("the hills of the landscape part as the page scrolls", async ({ page }) => {
  await page.goto("/");
  const layer = page.locator(".home-landscape svg .scene-depth-mountains").first();
  await expect(layer).toBeVisible();
  const height = () => layer.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m42);
  expect(await height()).toBe(0);
  await page.evaluate(() => scrollTo(0, 400));
  await expect.poll(height).toBeGreaterThan(50);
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
