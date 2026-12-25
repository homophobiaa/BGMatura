import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";

import { noCatalogFilters } from "@/features/literature/catalog-filters";
import { getLiteratureCatalog, listPublishedAuthorWorks, listRelatedWorks } from "@/features/literature/server/catalog";
import { findPublishedAuthorBySlug, listAuthorWorkConnections, listPublishedAuthors } from "@/features/literature/server/authors";
import { findPublishedWorkBySlug } from "@/features/literature/server/works";
import { sceneForWork } from "@/features/scenes/scene-names";
import { withDatabaseFixture } from "./fixtures";

it("searches Bulgarian titles and authors, combines facets, and hides draft relations", async () => {
  await withDatabaseFixture(async (database) => {
    const suffix = randomUUID();
    const author = await database.author.create({ data: { name: `Йовков ${suffix}`, slug: `fixture-${suffix}`, context: "Тестов контекст", status: "PUBLISHED" } });
    const hidden = await database.author.create({ data: { name: `Скрит автор ${suffix}`, slug: `fixture-${randomUUID()}` } });
    const publicWork = await database.work.create({ data: { title: `Песента ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id, genre: "Разказ", summary: "Само тестови данни", status: "PUBLISHED" } });
    const draft = await database.work.create({ data: { title: `Чернова ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id, genre: "Скрит жанр" } });
    const hiddenAuthorWork = await database.work.create({ data: { title: `Друго ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: hidden.id, genre: "Разказ", summary: "Само тестови данни", status: "PUBLISHED" } });
    const catalog = await getLiteratureCatalog({ ...noCatalogFilters, query: `ПЕСЕНТА ${suffix}` }, database);
    expect(catalog.works.map((entry) => entry.slug)).toEqual([publicWork.slug]);
    const byAuthor = await getLiteratureCatalog({ ...noCatalogFilters, query: `ЙОВКОВ ${suffix}`, author: author.slug, genre: "Разказ" }, database);
    expect(byAuthor.works.map((entry) => entry.slug)).toEqual([publicWork.slug]);
    expect(catalog.authors.map((entry) => entry.slug)).not.toContain(hidden.slug);
    expect(catalog.genres).not.toContain("Скрит жанр");
    const all = await getLiteratureCatalog({ ...noCatalogFilters, query: suffix }, database);
    expect(all.works.map((entry) => entry.slug)).not.toContain(draft.slug);
    expect(all.works.find((entry) => entry.slug === hiddenAuthorWork.slug)?.author).toBeNull();
    expect(JSON.stringify(all)).not.toContain(hidden.name);
    expect((await listPublishedAuthorWorks(author.slug, database)).map((entry) => entry.slug)).toEqual([publicWork.slug]);
    expect(await findPublishedAuthorBySlug(hidden.slug, database)).toBeNull();
    expect((await getLiteratureCatalog({ ...noCatalogFilters, query: suffix, author: author.slug, genre: "Няма" }, database)).works).toEqual([]);
    expect(catalog.works[0]).not.toHaveProperty("status");
    expect(catalog.works[0]).not.toHaveProperty("questions");
  });
});

it("offers the same author's works first, then the same theme's, and never a draft", async () => {
  await withDatabaseFixture(async (database) => {
    const suffix = randomUUID();
    const topic = await database.topic.create({ data: { title: `Тема ${suffix}`, slug: `fixture-${suffix}`, subject: "LITERATURE", status: "PUBLISHED" } });
    const createAuthor = (name: string) => database.author.create({ data: { name: `${name} ${suffix}`, slug: `fixture-${randomUUID()}`, context: "Само тестови данни", status: "PUBLISHED" } });
    const [author, other] = [await createAuthor("Йовков"), await createAuthor("Вазов")];
    const createWork = (title: string, authorId: string, topicId: string | null, status: "PUBLISHED" | "DRAFT" = "PUBLISHED") =>
      database.work.create({ data: { title: `${title} ${suffix}`, slug: `fixture-${randomUUID()}`, authorId, topicId, summary: "Само тестови данни", genre: "Разказ", status } });
    const work = await createWork("Шибил", author.id, topic.id);
    const sameTheme = await createWork("А", other.id, topic.id);
    const sameAuthor = await createWork("Я", author.id, null);
    await createWork("Чернова", author.id, topic.id, "DRAFT");
    await createWork("Чуждо", other.id, null);

    const related = await listRelatedWorks({ id: work.id, author, topic }, database);
    expect(related.map(({ slug }) => slug)).toEqual([sameAuthor.slug, sameTheme.slug]);
    expect(await listRelatedWorks({ id: work.id, author: null, topic: null }, database)).toEqual([]);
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
      { title: earlier.title, slug: earlier.slug, scene: sceneForWork(earlier.slug) },
      { title: later.title, slug: later.slug, scene: sceneForWork(later.slug) },
    ] }]);
  });
});

it("groups public works by their programme theme and hides draft themes", async () => {
  await withDatabaseFixture(async (database) => {
    const suffix = randomUUID();
    const author = await database.author.create({ data: { name: `Автор ${suffix}`, slug: `fixture-${suffix}`, context: "Само тестови данни.", status: "PUBLISHED" } });
    const topic = await database.topic.create({ data: { title: `Тема ${suffix}`, slug: `theme-${suffix}`, subject: "LITERATURE", status: "PUBLISHED" } });
    const draftTopic = await database.topic.create({ data: { title: `Скрита тема ${suffix}`, slug: `draft-theme-${suffix}`, subject: "LITERATURE" } });
    const work = (title: string, topicId: string | null, status: "DRAFT" | "PUBLISHED" = "PUBLISHED") => database.work.create({ data: {
      title: `${title} ${suffix}`, slug: `fixture-${randomUUID()}`, authorId: author.id, genre: "Разказ", summary: "Само тестови данни", status, topicId,
      titleMeaning: "Смисъл", composition: "Композиция", creationContext: "Създаване", sourceReference: "ПРИВАТЕН ИЗТОЧНИК",
    } });
    const listed = await work("В темата", topic.id);
    await work("Чернова в темата", topic.id, "DRAFT");
    const hiddenTopicWork = await work("В скрита тема", draftTopic.id);
    await work("Без тема", null);

    const catalog = await getLiteratureCatalog({ ...noCatalogFilters, topic: topic.slug }, database);
    expect(catalog.works.map((entry) => entry.slug)).toEqual([listed.slug]);
    expect(catalog.works[0]?.topicSlug).toBe(topic.slug);
    expect(catalog.topics).toContainEqual({ title: topic.title, slug: topic.slug });
    expect(catalog.topics.map((entry) => entry.slug)).not.toContain(draftTopic.slug);
    expect((await getLiteratureCatalog({ ...noCatalogFilters, topic: draftTopic.slug }, database)).works).toEqual([]);

    // The hidden theme is not named, and a theme outside the programme belongs to neither school year.
    const everything = await getLiteratureCatalog({ ...noCatalogFilters, query: suffix }, database);
    expect(everything.works.find(({ slug }) => slug === hiddenTopicWork.slug)?.topicSlug).toBeNull();
    for (const schoolYear of [11, 12] as const) {
      expect((await getLiteratureCatalog({ ...noCatalogFilters, query: suffix, schoolYear }, database)).works).toEqual([]);
    }

    const reading = await findPublishedWorkBySlug(listed.slug, database);
    expect(reading).toMatchObject({ topic: { title: topic.title, slug: topic.slug }, titleMeaning: "Смисъл", composition: "Композиция", creationContext: "Създаване" });
    expect(JSON.stringify(reading)).not.toContain("ПРИВАТЕН");
    expect((await findPublishedWorkBySlug(hiddenTopicWork.slug, database))?.topic).toBeNull();
  });
});
