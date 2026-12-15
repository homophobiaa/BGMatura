import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/**
 * Serious or critical WCAG 2.1 AA problems on the current page, the same scan motion.spec.ts runs on the
 * public pages, for the student flows (exam, practice, result).
 */
export async function seriousAxeViolations(page: Page) {
  // Let the focus-tier entrances (at most `base`) settle, so axe does not read a passing fade as low contrast.
  await page.waitForTimeout(400);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).slice(0, 3).join(", ")}`);
}
