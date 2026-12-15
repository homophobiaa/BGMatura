import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";

import { getLiteratureCatalog, listPublishedAuthorWorks } from "@/features/literature/server/catalog";
import { findPublishedAuthorBySlug, listAuthorWorkConnections, listPublishedAuthors } from "@/features/literature/server/authors";
import { withDatabaseFixture } from "./fixtures";

it("searches Bulgarian titles and authors, combines facets, and hides draft relations", async () => {
  await withDatabaseFixture(async (database) => {
    const suffix = randomUUID();
    const author = await database.author.create({ data: { name: `Йовков ${suffix}`, slug: `fixture-${suffix}`, context: "Тестов контекст", status: "PUBLISHED" } });
    const hidden = await database.author.create({ data: { name: `Скрит автор ${suffix}`, slug: `fixture-${randomUUID()}` } });
    const publicWork = await database.work.create({ data: { title: `Песента ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id, genre: "Разказ", summary: "Само тестови данни", status: "PUBLISHED" } });
    const draft = await database.work.create({ data: { title: `Чернова ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id, genre: "Скрит жанр" } });
    const hiddenAuthorWork = await database.work.create({ data: { title: `Друго ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: hidden.id, genre: "Разказ", summary: "Само тестови данни", status: "PUBLISHED" } });
    const catalog = await getLiteratureCatalog({ query: `ПЕСЕНТА ${suffix}`, author: "", genre: "" }, database);
    expect(catalog.works.map((entry) => entry.slug)).toEqual([publicWork.slug]);
    const byAuthor = await getLiteratureCatalog({ query: `ЙОВКОВ ${suffix}`, author: author.slug, genre: "Разказ" }, database);
    expect(byAuthor.works.map((entry) => entry.slug)).toEqual([publicWork.slug]);
    expect(catalog.authors.map((entry) => entry.slug)).not.toContain(hidden.slug);
    expect(catalog.genres).not.toContain("Скрит жанр");
    const all = await getLiteratureCatalog({ query: suffix, author: "", genre: "" }, database);
    expect(all.works.map((entry) => entry.slug)).not.toContain(draft.slug);
    expect(all.works.find((entry) => entry.slug === hiddenAuthorWork.slug)?.author).toBeNull();
    expect(JSON.stringify(all)).not.toContain(hidden.name);
    expect((await listPublishedAuthorWorks(author.slug, database)).map((entry) => entry.slug)).toEqual([publicWork.slug]);
    expect(await findPublishedAuthorBySlug(hidden.slug, database)).toBeNull();
    expect((await getLiteratureCatalog({ query: suffix, author: author.slug, genre: "Няма" }, database)).works).toEqual([]);
    expect(catalog.works[0]).not.toHaveProperty("status");
    expect(catalog.works[0]).not.toHaveProperty("questions");
  });
});

it("lists published authors for the index with only published works counted", async () => {
  await withDatabaseFixture(async (database) => {
    const suffix = randomUUID();
    const author = await database.author.create({ data: { name: `Вазов ${suffix}`, slug: `fixture-${suffix}`, context: `Само тестови данни. ${"Дълъг контекст. ".repeat(40)}`, status: "PUBLISHED" } });
    const lonely = await database.author.create({ data: { name: `Ботев ${suffix}`, slug: `fixture-${randomUUID()}`, context: "Кратък\n тестов   контекст", status: "PUBLISHED" } });
    const hidden = await database.author.create({ data: { name: `Скрит автор ${suffix}`, slug: `fixture-${randomUUID()}` } });
    await database.work.create({ data: { title: `Публично ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id, genre: "Разказ", summary: "Само тестови данни", status: "PUBLISHED" } });
    await database.work.create({ data: { title: `Чернова ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id } });
    const listed = (await listPublishedAuthors(database)).filter((entry) => entry.name.endsWith(suffix));
    expect(listed.map((entry) => entry.slug)).toEqual([lonely.slug, author.slug]);
    expect(listed.map((entry) => entry.slug)).not.toContain(hidden.slug);
    expect(listed[1]?.publishedWorkCount).toBe(1);
    expect(listed[0]?.publishedWorkCount).toBe(0);
    expect(listed[0]?.contextPreview).toBe("Кратък тестов контекст");
    expect(listed[1]?.contextPreview?.length).toBeLessThanOrEqual(221);
    expect(listed[1]).not.toHaveProperty("context");
  });
});

it("connects published authors only to their published works for the author map", async () => {
  await withDatabaseFixture(async (database) => {
    const suffix = randomUUID();
    const author = await database.author.create({ data: { name: `Елин Пелин ${suffix}`, slug: `fixture-${suffix}`, context: "Само тестови данни.", status: "PUBLISHED" } });
    const hidden = await database.author.create({ data: { name: `Скрит автор ${suffix}`, slug: `fixture-${randomUUID()}` } });
    const later = await database.work.create({ data: { title: `Ян Бибиян ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id, genre: "Повест", summary: "Само тестови данни", status: "PUBLISHED" } });
    const earlier = await database.work.create({ data: { title: `Андрешко ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id, genre: "Разказ", summary: "Само тестови данни", status: "PUBLISHED" } });
    await database.work.create({ data: { title: `Чернова ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id } });
    await database.work.create({ data: { title: `Скрито ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: hidden.id, genre: "Разказ", summary: "Само тестови данни", status: "PUBLISHED" } });
    const connections = (await listAuthorWorkConnections(database)).filter((entry) => entry.name.endsWith(suffix));
    expect(connections).toEqual([{ name: author.name, slug: author.slug, works: [
      { title: earlier.title, slug: earlier.slug, genre: "Разказ" },
      { title: later.title, slug: later.slug, genre: "Повест" },
    ] }]);
  });
});
