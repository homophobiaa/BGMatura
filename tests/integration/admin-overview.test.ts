import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { readEditorialOverview } from "@/features/admin/server/overview";
import { getDatabase } from "@/server/database";

const database = getDatabase();
const prefix = `overview-${randomUUID()}`;

afterAll(async () => {
  await database.author.deleteMany({ where: { slug: { startsWith: prefix } } });
});

describe("admin overview", () => {
  it("counts records by publication state and lists the latest edit first", async () => {
    const before = await readEditorialOverview(database);
    const authorsBefore = before.counts.find(({ kind }) => kind === "author");

    await database.author.create({ data: { name: "Чернова", slug: `${prefix}-draft` } });
    const latest = await database.author.create({ data: { name: "Публикуван", slug: `${prefix}-published`, context: "Контекст.", status: "PUBLISHED" } });

    const after = await readEditorialOverview(database);
    const authorsAfter = after.counts.find(({ kind }) => kind === "author");
    expect(authorsAfter?.draft).toBe((authorsBefore?.draft ?? 0) + 1);
    expect(authorsAfter?.published).toBe((authorsBefore?.published ?? 0) + 1);
    expect(after.counts.map(({ kind }) => kind)).toEqual(["author", "work", "topic", "lesson", "question", "passage", "exam"]);
    expect(after.recent[0]).toMatchObject({ kind: "author", id: latest.id, label: "Публикуван", published: true });
    expect(after.recent.length).toBeLessThanOrEqual(8);
  });

  it("reports activity as numbers only", async () => {
    const { activity } = await readEditorialOverview(database);
    expect(Object.keys(activity).toSorted()).toEqual(["completed", "examsStarted", "practiceStarted"]);
    for (const value of Object.values(activity)) expect(Number.isInteger(value)).toBe(true);
  });
});
