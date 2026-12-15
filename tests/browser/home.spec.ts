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

const steps = [
  { id: "stapka-uchi", label: "Учи" },
  { id: "stapka-testove", label: "Тестове" },
  { id: "stapka-obratna-vrazka", label: "Обратна връзка" },
  { id: "stapka-probna-matura", label: "Пробна матура" },
  { id: "stapka-pregled", label: "Преглед" },
];

/** Opacity of the element times that of every ancestor: what the reader actually sees. */
function seenOpacity(selector: string) {
  const element = document.querySelector(selector);
  let opacity = 1;
  for (let node = element; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
  return opacity;
}

test.describe("homepage without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // React streams a Suspense boundary out of line, to be revealed by a script, once the page grows
  // past its chunk size. A loading boundary above the homepage would hide it without JavaScript.
  test("shows every scene, every storyboard step, and the call to action", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /Учи с разбиране/ })).toBeVisible();
    for (const { id } of steps) await expect(page.locator(`#${id}-title`)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Започни безплатно, без регистрация." })).toBeVisible();
  });
});

test.describe("homepage with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("is an ordinary stack of sections with nothing pinned or animated", async ({ page }) => {
    await page.goto("/");
    const stages = await page.locator("main section[aria-labelledby] > div, #kak-raboti > ol > li > div").evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).position));
    expect(stages).toHaveLength(7);
    expect(new Set(stages)).toEqual(new Set(["static"]));
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    for (const { id } of steps) {
      expect(await page.evaluate(seenOpacity, `#${id}-title`)).toBe(1);
    }
    // The demo clock does not run with reduced motion.
    const clock = page.locator("#stapka-probna-matura time");
    const shown = await clock.textContent();
    await page.waitForTimeout(1500);
    await expect(clock).toHaveText(shown ?? "");
  });
});

test("every step link lands on a readable step", async ({ page }) => {
  await page.goto("/");
  for (const { id, label } of steps) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole("navigation", { name: "Твоята подготовка, стъпка по стъпка" }).getByRole("link", { name: label }).click();
    await expect(page.locator(`#${id}-title`)).toBeInViewport();
    await expect.poll(() => page.evaluate(seenOpacity, `#${id}-title`)).toBeGreaterThan(0.95);
  }
});

test("the next and back controls move through the storyboard", async ({ page }) => {
  await page.goto("/#stapka-uchi");
  for (const [index, { id, label }] of steps.entries()) {
    if (index === 0) continue;
    await page.locator(`#${steps[index - 1]?.id ?? ""}`).getByRole("link", { name: `Напред: ${label}` }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect.poll(() => page.evaluate(seenOpacity, `#${id}-title`)).toBeGreaterThan(0.95);
  }
  await page.locator("#stapka-pregled").getByRole("link", { name: "Назад: Пробна матура" }).click();
  await expect(page).toHaveURL(/#stapka-probna-matura$/);
});

test("missing public content returns HTTP 404", async ({ page }) => {
  const response = await page.goto("/content-that-does-not-exist");
  expect(response?.status()).toBe(404);
});
