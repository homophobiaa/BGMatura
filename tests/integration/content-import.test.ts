import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestAdmin } from "../fixtures/admin-session";
import { newVersion, syntheticPackage, syntheticSettings } from "../fixtures/question-package";
import { getDatabase } from "@/server/database";
import { parsePackage } from "@/features/content-import/package-schema";
import { importPackage } from "@/features/content-import/server/import-package";
import { publishApproved } from "@/features/content-import/server/publish-approved";
import { formatImportReport, formatNotes, type ImportReport, type RecordKind } from "@/features/content-import/report";
import { readQuestionForEditor } from "@/features/admin/server/question-editing";
import { saveQuestionDraft } from "@/features/questions/server/question-drafts";

const database = getDatabase();
const run = randomUUID().slice(0, 8);
const prefix = `import-${run}`;
const topicSlug = `${prefix}-pravopis`;
const settings = syntheticSettings(topicSlug);
const sources: string[] = [];
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let picture: Buffer;

/** Each test has its own source, so tests do not depend on each other's records. */
function newImport(changes: Parameters<typeof syntheticSettings>[1] = {}) {
  const sourceKey = `${prefix}-${sources.length}`;
  sources.push(sourceKey);
  const content = syntheticPackage(sourceKey);
  const input = () => ({
    sourceKey, package: parsePackage(content), settings: { ...settings, ...changes },
    readImage: (path: string) => Promise.resolve(path === "assets/diagram.png" ? picture : null),
  });
  return {
    sourceKey, content,
    import: (dryRun = false) => importPackage(input(), database, { dryRun }),
    publish: (dryRun = false) => publishApproved(input(), database, { dryRun }),
    question: (externalId: string) => database.question.findUniqueOrThrow({ where: { sourceKey_externalId: { sourceKey, externalId } }, include: { options: true, provenance: true, passages: true } }),
  };
}

const decisionsOf = (report: ImportReport, kind: RecordKind) => Object.fromEntries(report.records.filter((line) => line.kind === kind).map(({ id, decision }) => [id, decision]));
const questionIds = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "R1", "R2"];
const all = (decision: string) => Object.fromEntries(questionIds.map((id) => [id, decision]));

beforeAll(async () => {
  admin = await createTestAdmin(database);
  picture = await sharp({ create: { width: 40, height: 20, channels: 3, background: "#884422" } }).png().toBuffer();
  await database.topic.create({ data: { title: `${prefix} правопис`, slug: topicSlug, subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED" } });
});

afterAll(async () => {
  const where = { sourceKey: { in: sources } };
  const images = await database.passage.findMany({ where, select: { imageId: true } });
  await database.question.updateMany({ where, data: { status: "DRAFT", correctOptionId: null } });
  await database.question.deleteMany({ where });
  await database.passage.deleteMany({ where });
  await database.contentImage.deleteMany({ where: { id: { in: images.flatMap(({ imageId }) => imageId ?? []) } } });
  await database.work.deleteMany({ where: { OR: [where, { title: { startsWith: prefix } }] } });
  await database.author.deleteMany({ where: { name: { startsWith: prefix } } });
  await database.topic.deleteMany({ where: { title: { startsWith: prefix } } });
  await database.contentSource.deleteMany({ where: { key: { in: sources } } });
  await admin.cleanup();
});

describe("importing a package", () => {
  it("reports a dry run without writing, then imports everything as drafts, and a rerun changes nothing", async () => {
    const source = newImport();
    const planned = await source.import(true);
    expect(await database.contentSource.count({ where: { key: source.sourceKey } })).toBe(0);
    expect(await database.author.count({ where: { name: { startsWith: source.sourceKey } } })).toBe(0);

    const report = await source.import();
    expect(report).toEqual(planned);
    expect(decisionsOf(report, "question")).toEqual(all("new"));
    expect(formatImportReport(report)).not.toContain("SECRET_");

    const stored = await database.question.findMany({ where: { sourceKey: source.sourceKey }, include: { provenance: true } });
    expect(stored.every(({ status }) => status === "DRAFT")).toBe(true);
    expect(stored.some(({ provenance }) => provenance?.reviewStatus === "REVIEWED")).toBe(false);
    const choice = await source.question("Q1");
    expect(choice.options.find(({ id }) => id === choice.correctOptionId)?.text).toBe("SECRET_A");
    expect((await source.question("Q3")).passages).toHaveLength(2);
    expect(await database.work.findFirst({ where: { sourceKey: source.sourceKey } })).toMatchObject({ status: "DRAFT", summary: null, importantIdeas: ["първа идея", "втора идея"] });

    const rerun = await source.import();
    expect(rerun.records.every(({ decision }) => decision === "unchanged")).toBe(true);
  });

  it("can be opened and saved in the editor without becoming an edited record", async () => {
    const source = newImport();
    await source.import();
    for (const externalId of questionIds) {
      const { id } = await source.question(externalId);
      expect(await readQuestionForEditor(id, admin.headers)).toMatchObject({ id });
    }
  });

  it("updates untouched drafts from a new version, and reports instead of overwriting an editor's work", async () => {
    const source = newImport();
    await source.import();
    const edited = await source.question("Q4");
    const provenance = { origin: "ORIGINAL", editorName: "Редактор", reviewStatus: "UNREVIEWED" };
    await saveQuestionDraft({ id: edited.id, expectedUpdatedAt: edited.updatedAt.toISOString(), subject: edited.subject, type: edited.type, assessmentMode: "SELF_REVIEW",
      prompt: `${source.sourceKey} редактирано`, referenceGuidance: "Насоки.", provenance }, admin.headers);
    expect(decisionsOf(await source.import(), "question")).toEqual({ ...all("unchanged"), Q4: "kept" });

    newVersion(source.content, "Q1", { prompt: `${source.sourceKey} ново условие`, options: ["Г", "Д"] });
    newVersion(source.content, "Q4", { prompt: `${source.sourceKey} друго` });
    const report = await source.import();
    expect(decisionsOf(report, "question")).toEqual({ ...all("unchanged"), Q1: "changed", Q4: "conflict" });
    expect(formatImportReport(report)).toContain("question Q4");
    const updated = await source.question("Q1");
    expect(updated).toMatchObject({ prompt: `${source.sourceKey} ново условие`, sourceVersion: "2" });
    expect(updated.options.map(({ text }) => text).sort()).toEqual(["Г", "Д"]);
    expect((await source.question("Q4")).prompt).toBe(`${source.sourceKey} редактирано`);
  });

  it("writes nothing when one record cannot be stored", async () => {
    const source = newImport({ sectionTopics: { "Правопис": "no-such-topic" } });
    await expect(source.import()).rejects.toMatchObject({ problems: [expect.stringContaining("no-such-topic")] });
    expect(await database.contentSource.count({ where: { key: source.sourceKey } })).toBe(0);
  });

  it("fills only the empty notes of a work that was here before, and leaves a published one alone", async () => {
    for (const status of ["DRAFT", "PUBLISHED"] as const) {
      const source = newImport();
      const author = await database.author.create({ data: { name: `${source.sourceKey} автор`, slug: `${source.sourceKey}-avtor`, context: "Мой текст.", status } });
      const work = await database.work.create({ data: { title: `${source.sourceKey} творба`, slug: `${source.sourceKey}-tvorba`, authorId: author.id, genre: "Мой жанр", status,
        summary: "Резюме.", interpretation: "Тълкуване.", themes: ["тема"], importantIdeas: ["идея"] } });
      await source.import();
      const after = await database.work.findUniqueOrThrow({ where: { id: work.id } });
      expect(after).toMatchObject({ genre: "Мой жанр", status, composition: status === "DRAFT" ? "Композиция." : null });
      expect((await database.author.findUniqueOrThrow({ where: { id: author.id } })).context).toBe("Мой текст.");
      expect(decisionsOf(await source.import(), "work")).toEqual({ work: "kept" });
    }
  });

  it("reports questions that the bank already has", async () => {
    const first = newImport();
    await first.import();
    const second = newImport();
    second.content.main.questions = second.content.main.questions.map((question) => (question.id === "Q1" ? { ...question, prompt: `${first.sourceKey}, условие Q1!` } : question));
    const { id } = await first.question("Q1");
    expect(formatImportReport(await second.import(true))).toContain(`Q1 = ${id}`);
  });
});

describe("publishing the approved questions", () => {
  it("publishes what is complete, skips the rest with a reason, and leaves the review part alone", async () => {
    const source = newImport();
    expect(formatNotes((await source.publish(true)).notes)).toContain("Not imported yet (6)");
    await source.import();
    expect((await source.publish(true)).published).toEqual(["Q1", "Q3", "Q4"]);
    expect((await source.question("Q1")).status).toBe("DRAFT");

    const report = await source.publish();
    expect(report.published).toEqual(["Q1", "Q3", "Q4"]);
    expect(report.publishedPassages.sort()).toEqual(["Q3#1", "Q3#2"]);
    const reasonsOf = (id: string) => [...report.notes].filter(([, ids]) => ids.includes(id)).map(([reason]) => reason).join("\n");
    expect(reasonsOf("Q2")).toContain("rights");
    expect(reasonsOf("Q5")).toContain("topic is not published");
    expect(reasonsOf("Q5")).toContain("linked work");
    expect(reasonsOf("Q6")).toContain("picture is missing");
    expect(formatNotes(report.notes)).not.toMatch(/SECRET_|R1|R2/);
    expect(await source.question("Q1")).toMatchObject({ status: "PUBLISHED", provenance: { reviewStatus: "REVIEWED", reviewedBy: "Тестов учител", reviewedAt: new Date("2001-02-03") } });
    expect((await source.question("R1")).status).toBe("DRAFT");

    expect(await source.publish()).toMatchObject({ published: [], alreadyPublished: ["Q1", "Q3", "Q4"] });
    newVersion(source.content, "Q1", { prompt: `${source.sourceKey} по-късно` });
    expect(decisionsOf(await source.import(), "question")).toMatchObject({ Q1: "conflict", Q3: "kept" });
    expect((await source.question("Q1")).prompt).toBe(`${source.sourceKey} условие Q1`);
  });

  it("does not stretch the approval to edited, renewed or repeated questions", async () => {
    const source = newImport();
    source.content.main.questions = source.content.main.questions.map((question) => (question.id === "Q4" ? { ...question, prompt: `${source.sourceKey} условие Q3`, docs: [] } : question));
    source.content.additional.questions = [];
    source.content.additional.keys = {};
    source.content.additional.feedback = {};
    await source.import();
    const { id } = await source.question("Q1");
    await database.question.update({ where: { id }, data: { explanation: "Променено." } });
    newVersion(source.content, "Q3");
    const { published, notes } = await source.publish(true);
    expect(published).toEqual(["Q4"]);
    expect(formatNotes(notes)).toMatch(/An editor changed it[^\n]*\n {2}Q1/);
    expect(formatNotes(notes)).toMatch(/another version[^\n]*\n {2}Q3/);

    source.content.main.questions = source.content.main.questions.map((question) => (question.id === "Q5" ? { ...question, prompt: `${source.sourceKey} условие Q1`, options: ["Б", "SECRET_A", "В"] } : question));
    expect(formatNotes((await source.publish(true)).notes)).toMatch(/Repeats another question[^\n]*\n {2}Q1, Q5/);
  });

  it("needs a recorded approval", async () => {
    const source = newImport();
    const input = { sourceKey: source.sourceKey, package: parsePackage(source.content), settings: { ...settings, approval: undefined } };
    await expect(publishApproved(input, database, { dryRun: true })).rejects.toMatchObject({ problems: [expect.stringContaining("approval")] });
  });
});

describe("the command", () => {
  const command = (args: string[]) => promisify(execFile)(process.execPath, ["scripts/import-question-bank.ts", ...args], { env: { ...process.env, DIRECT_URL: "" } });

  it("imports a folder and never prints an answer", async () => {
    const folder = await mkdtemp(join(tmpdir(), "bgmatura-import-"));
    const sourceKey = `${prefix}-${sources.length}`;
    sources.push(sourceKey);
    try {
      const content = syntheticPackage(sourceKey);
      for (const [name, value] of Object.entries({ "data/catalog": content.catalog, "data/questions": content.main.questions, "data/keys": content.main.keys, "data/feedback": content.main.feedback, settings })) {
        await mkdir(join(folder, "data"), { recursive: true });
        await writeFile(join(folder, `${name}.json`), JSON.stringify(value));
      }
      await mkdir(join(folder, "public", "assets"), { recursive: true });
      await writeFile(join(folder, "public", "assets", "diagram.png"), picture);
      const options = ["--source", sourceKey, "--path", folder, "--settings", join(folder, "settings.json")];

      const dryRun = await command([...options, "--dry-run"]);
      expect(dryRun.stdout).toContain("Dry run: nothing was written.");
      expect(await database.question.count({ where: { sourceKey } })).toBe(0);
      const imported = await command(options);
      expect(imported.stdout).toContain("6 questions (6 approved)");
      expect(await database.question.count({ where: { sourceKey } })).toBe(6);
      expect(dryRun.stdout + dryRun.stderr + imported.stdout + imported.stderr).not.toContain("SECRET_");

      await writeFile(join(folder, "data", "keys.json"), '{ "Q1": SECRET_BROKEN');
      const broken = await command(options).catch((error: { stderr: string }) => error);
      expect(broken.stderr).toContain("data/keys.json: not valid JSON.");
      expect(broken.stderr).not.toContain("SECRET_");
    } finally {
      await rm(folder, { recursive: true });
    }
  }, 60_000);

  it("refuses a package inside the public repository", async () => {
    await expect(command(["--source", "x", "--path", "tests"])).rejects.toMatchObject({ stderr: expect.stringContaining("outside the repository") as string });
  });
});
