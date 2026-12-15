import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { saveAuthorDraft } from "@/features/literature/server/author-drafts";
import { listTimelineWorks } from "@/features/literature/server/authors";
import { saveWorkDraft } from "@/features/literature/server/work-drafts";
import { getDatabase } from "@/server/database";
import { createTestAdmin } from "../fixtures/admin-session";

const database = getDatabase();
const prefix = `timeline-${randomUUID()}`;
let admin: Awaited<ReturnType<typeof createTestAdmin>>;

beforeAll(async () => { admin = await createTestAdmin(database); });
afterAll(async () => {
  await database.work.deleteMany({ where: { slug: { startsWith: prefix } } });
  await database.author.deleteMany({ where: { slug: { startsWith: prefix } } });
  await admin.cleanup();
});

function author(overrides: Record<string, unknown> = {}) {
  return { name: "Автор", slug: `${prefix}-${randomUUID()}`, context: "Контекст.", ...overrides };
}

describe("reviewed years for the literature timeline", () => {
  it("saves optional years and rejects impossible ones", async () => {
    const saved = await saveAuthorDraft(author({ birthYear: 1850, deathYear: 1921 }), admin.headers, database);
    expect(saved).toMatchObject({ birthYear: 1850, deathYear: 1921 });
    expect(await saveAuthorDraft(author(), admin.headers, database)).toMatchObject({ birthYear: null, deathYear: null });

    await expect(saveAuthorDraft(author({ birthYear: 1900, deathYear: 1850 }), admin.headers, database))
      .rejects.toMatchObject({ fields: { deathYear: ["The death year cannot be before the birth year."] } });
    for (const year of [1878.5, 99, 3000, "1878"]) {
      await expect(saveAuthorDraft(author({ birthYear: year }), admin.headers, database))
        .rejects.toMatchObject({ fields: { birthYear: ["Enter a whole year between 800 and 2100."] } });
    }
    // The database refuses the same, even if the application check is bypassed.
    await expect(database.author.update({ where: { id: saved.id }, data: { deathYear: 1800 } })).rejects.toThrow();
  });

  it("places only published works with a reviewed year, and names only published authors", async () => {
    const published = await saveAuthorDraft(author({ birthYear: 1850, deathYear: 1921 }), admin.headers, database);
    await database.author.update({ where: { id: published.id }, data: { status: "PUBLISHED" } });
    const draftAuthor = await saveAuthorDraft(author(), admin.headers, database);

    const work = (slug: string, authorId: string, year: number | null) => saveWorkDraft({
      title: slug, slug: `${prefix}-${slug}`, authorId, genre: "разказ", summary: "Резюме.", year,
    }, admin.headers, database);
    const dated = await work("dated", published.id, 1894);
    const undated = await work("undated", published.id, null);
    const unpublished = await work("draft", published.id, 1890);
    const orphan = await work("orphan", draftAuthor.id, 1901);
    await database.work.updateMany({ where: { id: { in: [dated.id, undated.id, orphan.id] } }, data: { status: "PUBLISHED" } });
    expect(unpublished.status).toBe("DRAFT");

    const { works, withoutYear } = await listTimelineWorks(database);
    const mine = works.filter(({ slug }) => slug.startsWith(prefix));
    expect(mine.map(({ slug, year }) => [slug, year]).toSorted()).toEqual([[`${prefix}-dated`, 1894], [`${prefix}-orphan`, 1901]]);
    expect(mine.find(({ slug }) => slug === `${prefix}-dated`)?.author).toMatchObject({ birthYear: 1850, deathYear: 1921 });
    expect(mine.find(({ slug }) => slug === `${prefix}-orphan`)?.author).toBeNull();
    expect(withoutYear).toBeGreaterThanOrEqual(1);
  });
});
