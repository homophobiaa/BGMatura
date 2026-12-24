import { describe, expect, it } from "vitest";

import type { Prisma } from "@/generated/prisma/client";
import { withDatabaseFixture } from "./fixtures";

const source = { key: "test-package", title: "Тестов пакет", receivedOn: new Date("2026-12-01") };
const question = { subject: "LITERATURE", type: "ARGUMENTATIVE_WRITING", assessmentMode: "SELF_REVIEW", referenceGuidance: "", prompt: "Тестово условие" } as const;
const identity = { sourceKey: source.key, externalId: "Q-1", sourceVersion: "1" };

describe("content sources and imported records", () => {
  it("finds an imported question again by its source and external ID", async () => {
    await withDatabaseFixture(async (database) => {
      await database.contentSource.create({ data: source });
      const created = await database.question.create({ data: { ...question, ...identity } });

      const found = await database.question.findUnique({
        where: { sourceKey_externalId: { sourceKey: source.key, externalId: "Q-1" } },
      });
      expect(found?.id).toBe(created.id);
    });
  });

  it("refuses the same external ID twice in one source, for questions and for works", async () => {
    await withDatabaseFixture(async (database) => {
      await database.contentSource.create({ data: source });
      await database.question.create({ data: { ...question, ...identity } });
      await expect(database.question.create({ data: { ...question, ...identity, sourceVersion: "2" } })).rejects.toMatchObject({ code: "P2002" });
    });
    await withDatabaseFixture(async (database) => {
      await database.contentSource.create({ data: source });
      const author = await database.author.create({ data: { name: "Тестов автор", slug: "content-source-author" } });
      const work = { title: "Тестова творба", authorId: author.id, ...identity };
      await database.work.create({ data: { ...work, slug: "content-source-first" } });
      await expect(database.work.create({ data: { ...work, slug: "content-source-second" } })).rejects.toMatchObject({ code: "P2002" });
    });
  });

  it("allows the same external ID in two sources and any number of records without one", async () => {
    await withDatabaseFixture(async (database) => {
      await database.contentSource.createMany({ data: [source, { ...source, key: "other-package" }] });
      await database.question.create({ data: { ...question, ...identity } });
      await database.question.create({ data: { ...question, ...identity, sourceKey: "other-package" } });
      await database.question.createMany({ data: [question, question] });
      expect(await database.question.count({ where: { externalId: "Q-1" } })).toBe(2);
    });
  });

  const rejectedIdentities: [string, Partial<Prisma.QuestionUncheckedCreateInput>][] = [
    ["an external ID without a source", { externalId: "Q-1", sourceVersion: "1" }],
    ["a source without an external ID", { sourceKey: source.key, sourceVersion: "1" }],
    ["a source without a version", { sourceKey: source.key, externalId: "Q-1" }],
    ["a blank external ID", { ...identity, externalId: " " }],
  ];

  it.each(rejectedIdentities)("rejects %s", async (_description, fields) => {
    await withDatabaseFixture(async (database) => {
      await database.contentSource.create({ data: source });
      await expect(database.question.create({ data: { ...question, ...fields } })).rejects.toThrow("Question_source_identity");
    });
  });

  it("keeps a source that records still refer to", async () => {
    await withDatabaseFixture(async (database) => {
      await database.contentSource.create({ data: source });
      await database.question.create({ data: { ...question, ...identity } });
      await expect(database.contentSource.delete({ where: { key: source.key } })).rejects.toMatchObject({ code: "P2003" });
    });
  });

  it("rejects a source key that is not a plain lowercase name", async () => {
    await withDatabaseFixture(async (database) => {
      await expect(database.contentSource.create({ data: { ...source, key: "Test Package" } })).rejects.toThrow("ContentSource_key_format");
    });
  });
});
