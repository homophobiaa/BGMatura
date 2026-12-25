import { expect, test } from "@playwright/test";

import { createMotionContent } from "./support/motion-fixtures";

/**
 * Whole pages compared with an approved picture of them. Pictures depend on the operating system's font
 * rendering, so this runs only on request (`npm run test:visual`), against pictures kept per platform, and
 * not in CI. The pages are still (reduced motion), because living scenes never look the same twice.
 * See documentation/FEATURES/motion-quality.md.
 */
test.skip(!process.env.VISUAL_REGRESSION, "Run with npm run test:visual.");
test.use({ reducedMotion: "reduce" });

const content = createMotionContent("snimka");
test.beforeAll(async () => {
  if (process.env.VISUAL_REGRESSION) await content.create();
});
test.afterAll(async () => content.remove());

const pages = [
  { name: "home", path: "/" },
  { name: "uchi", path: "/uchi" },
  { name: "work", path: `/literatura/${content.slugs.work}` },
  { name: "lesson", path: `/balgarski-ezik/${content.slugs.lesson}` },
  { name: "za-proekta", path: "/za-proekta" },
  { name: "vhod", path: "/vhod" },
  { name: "missing", path: "/nyama-takava-stranica" },
] as const;

test.describe.configure({ mode: "serial" });

for (const width of [390, 1280]) {
  test(`pages at ${width}px look as approved`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const { name, path } of pages) {
      await page.goto(path);
      // Pictures load as they come near the screen.
      await page.evaluate(async () => {
        for (const image of document.images) image.loading = "eager";
        await Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));
        await document.fonts.ready;
      });
      await expect.soft(page).toHaveScreenshot(`${name}-${width}.png`, { fullPage: true, animations: "disabled", caret: "hide", maxDiffPixelRatio: 0.01 });
    }
  });
}
