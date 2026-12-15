import { expect, test } from "@playwright/test";

test("robots.txt keeps private areas out and points at the sitemap", async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "One request is enough.");
  const robots = await (await request.get("/robots.txt")).text();
  for (const path of ["/admin", "/api/", "/matura/opit/", "/rezultati/", "/istoriya", "/profil"]) {
    expect(robots).toContain(`Disallow: ${path}`);
  }
  expect(robots).toContain("Sitemap: http://127.0.0.1:3102/sitemap.xml");
});

test("the sitemap lists absolute public URLs and nothing private", async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "One request is enough.");
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  const urls = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url ?? "");
  expect(urls).toEqual(expect.arrayContaining(["http://127.0.0.1:3102/", "http://127.0.0.1:3102/literatura", "http://127.0.0.1:3102/matura"]));
  expect(urls.every((url) => url.startsWith("http://127.0.0.1:3102/"))).toBe(true);
  expect(urls.filter((url) => /\/(admin|api|rezultati|istoriya|profil|vhod)\b|\/opit\//.test(url))).toEqual([]);
});

test("private pages ask not to be indexed", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Metadata does not depend on the viewport.");
  for (const path of ["/vhod", "/istoriya", "/rezultati/00000000-0000-4000-8000-000000000000", "/matura/opit/00000000-0000-4000-8000-000000000000"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute("content", /noindex/);
  }
});
