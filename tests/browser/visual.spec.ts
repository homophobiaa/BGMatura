import { expect, test } from "@playwright/test";

/**
 * Visual regression of the showcase pages at fixed scroll positions. Screenshots depend on the
 * operating system's font rendering, so this runs only on request (`npm run test:visual`), against
 * baselines kept per platform, and not in CI. See documentation/FEATURES/motion-quality.md.
 */
test.skip(!process.env.VISUAL_REGRESSION, "Run with npm run test:visual.");

const widths = [320, 390, 768, 1280] as const;
const pages = [
  { name: "home", path: "/" },
  { name: "uchi", path: "/uchi" },
  { name: "za-proekta", path: "/za-proekta" },
] as const;
const positions = [0, 0.33, 0.66, 1] as const;

for (const { name, path } of pages) {
  for (const width of widths) {
    test(`${name} at ${width}px`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== "desktop-chromium", "Widths are set here, not by the project.");
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      for (const position of positions) {
        await page.evaluate((share) => scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * share)), position);
        // Scroll-driven motion is a function of position; two frames let it settle deterministically.
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await expect(page).toHaveScreenshot(`${name}-${width}-${Math.round(position * 100)}.png`, {
          animations: "disabled", caret: "hide", maxDiffPixelRatio: 0.01,
        });
      }
    });
  }
}
