import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestAdmin, createTestStudent } from "../fixtures/admin-session";
import { withDatabaseFixture } from "./fixtures";
import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import { POST as uploadRoute } from "@/app/api/admin/images/route";
import { GET as imageRoute } from "@/app/izobrazheniya/[id]/route";
import { readQuestionForEditor } from "@/features/admin/server/question-editing";
import { finishAttempt, readAttempt, saveAttemptAnswer } from "@/features/attempts/server/session";
import { startPractice } from "@/features/attempts/server/start";
import { contentImageSchema } from "@/features/images/image";
import { setLearningPublication } from "@/features/learning/server/publication";
import { saveQuestionDraft } from "@/features/questions/server/question-drafts";
import { setQuestionPublication } from "@/features/questions/server/question-status";
import { saveTopicDraft } from "@/features/topics/server/topic-drafts";

const database = getDatabase();
const prefix = `image-${randomUUID()}`;
const url = "http://127.0.0.1:3102/api/admin/images";
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let student: Awaited<ReturnType<typeof createTestStudent>>;

const picture = (width = 60, height = 30) => sharp({ create: { width, height, channels: 3, background: "#884422" } });

function uploadForm(file: Buffer | string, fields: Record<string, string> = {}) {
  const form = new FormData();
  form.set("file", new File([typeof file === "string" ? file : new Uint8Array(file)], "PRIVATE_NAME.png", { type: "image/png" }));
  const description = { alt: "Тестова картина", credit: `PRIVATE_CREDIT ${prefix}`, licence: "CC0", sourceNote: "PRIVATE_NOTE", ...fields };
  for (const [name, value] of Object.entries(description)) form.set(name, value);
  return form;
}

function send(form: FormData, headers: Headers) {
  return uploadRoute(new Request(url, { method: "POST", headers, body: form }));
}

async function uploaded(fields: Record<string, string> = {}, file?: Buffer) {
  const response = await send(uploadForm(file ?? await picture().png().toBuffer(), fields), admin.headers);
  expect(response.status).toBe(200);
  const body = await response.json() as { record: unknown };
  return contentImageSchema.parse(body.record);
}

const read = (id: string) => imageRoute(new Request(`http://127.0.0.1/izobrazheniya/${id}`), { params: Promise.resolve({ id }) });

beforeAll(async () => {
  admin = await createTestAdmin(database);
  student = await createTestStudent(database, `${prefix}@example.test`);
});

afterAll(async () => {
  const questions = await database.question.findMany({ where: { prompt: { startsWith: prefix } }, select: { id: true } });
  const ids = questions.map(({ id }) => id);
  await database.attempt.deleteMany({ where: { questions: { some: { questionId: { in: ids } } } } });
  await database.questionSnapshot.deleteMany({ where: { questionId: { in: ids } } });
  await database.question.deleteMany({ where: { id: { in: ids } } });
  await database.contentImage.deleteMany({ where: { credit: { contains: prefix } } });
  await database.topic.deleteMany({ where: { slug: { startsWith: prefix } } });
  await student.cleanup();
  await admin.cleanup();
});

describe("uploading an image", () => {
  it("stores a clean WebP with its size and serves it for good", async () => {
    const withMetadata = await picture().withExif({ IFD0: { ImageDescription: "PRIVATE_METADATA" } }).jpeg().toBuffer();
    expect(withMetadata.includes("PRIVATE_METADATA")).toBe(true);
    const image = await uploaded({}, withMetadata);
    expect(image).toMatchObject({ width: 60, height: 30, alt: "Тестова картина", licence: "CC0" });

    const response = await read(image.id);
    expect(response.headers.get("Content-Type")).toBe("image/webp");
    expect(response.headers.get("Cache-Control")).toContain("immutable");
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(await sharp(bytes).metadata()).toMatchObject({ format: "webp", width: 60, height: 30 });
    expect(bytes.includes("PRIVATE_")).toBe(false);
  });

  it("limits the longest side and keeps the proportions", async () => {
    expect(await uploaded({}, await picture(3200, 1600).png().toBuffer())).toMatchObject({ width: 1600, height: 800 });
  });

  it("refuses visitors, students and requests from another site", async () => {
    const before = await database.contentImage.count();
    const file = await picture().png().toBuffer();
    expect((await send(uploadForm(file), new Headers({ origin: "http://127.0.0.1:3102" }))).status).toBe(401);
    expect((await send(uploadForm(file), student.headers)).status).toBe(401);
    const foreign = new Headers(admin.headers);
    foreign.set("origin", "https://attacker.example");
    expect((await send(uploadForm(file), foreign)).ok).toBe(false);
    expect(await database.contentImage.count()).toBe(before);
  });

  it.each([
    ["a text file with an image name", () => Promise.resolve(uploadForm("<script>alert(1)</script>")), "file"],
    ["an SVG", () => Promise.resolve(uploadForm('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>')), "file"],
    ["a GIF", async () => uploadForm(await picture().gif().toBuffer()), "file"],
    ["a file over the limit", () => Promise.resolve(uploadForm(Buffer.alloc(5 * 1024 * 1024))), "file"],
    ["no description", async () => uploadForm(await picture().png().toBuffer(), { alt: " " }), "alt"],
    ["no credit", async () => uploadForm(await picture().png().toBuffer(), { credit: "" }), "credit"],
    ["no licence", async () => uploadForm(await picture().png().toBuffer(), { licence: "" }), "licence"],
  ])("refuses %s", async (_name, form, field) => {
    const response = await send(await form(), admin.headers);
    expect(response.status).toBe(400);
    expect(((await response.json()) as { fields: Record<string, unknown> }).fields).toHaveProperty(field);
  });

  it("answers an unknown or invalid address with 404", async () => {
    expect((await read(randomUUID())).status).toBe(404);
    expect((await read("x")).status).toBe(404);
  });
});

describe("image constraints", () => {
  const row = { data: new Uint8Array([1]), width: 1, height: 1, alt: "Тест", credit: "Тест", licence: "CC0" } satisfies Prisma.ContentImageCreateInput;

  it("never change a stored image", async () => {
    await withDatabaseFixture(async (transaction) => {
      const { id } = await transaction.contentImage.create({ data: row });
      await expect(transaction.contentImage.update({ where: { id }, data: { alt: "Друго" } })).rejects.toThrow("immutable");
    });
  });

  it("keep an image in use", async () => {
    await withDatabaseFixture(async (transaction) => {
      const { id: imageId } = await transaction.contentImage.create({ data: row });
      await transaction.passage.create({ data: { title: "Тест", subject: "LITERATURE", content: { version: 1, blocks: [] }, imageId } });
      await expect(transaction.contentImage.delete({ where: { id: imageId } })).rejects.toMatchObject({ code: "P2003" });
    });
  });

  it.each([["ContentImage_alt_nonblank", { alt: " " }], ["ContentImage_licence_nonblank", { licence: "" }], ["ContentImage_dimensions", { width: 0 }], ["ContentImage_data_size", { data: new Uint8Array() }]])("enforce %s", async (constraint, fields) => {
    await withDatabaseFixture(async (transaction) => {
      await expect(transaction.contentImage.create({ data: { ...row, ...fields } })).rejects.toThrow(constraint);
    });
  });
});

describe("a question with an image", () => {
  it("hides the credit until the answer, refuses a revealing description and survives a replacement", async () => {
    const topic = await saveTopicDraft({ title: "Тестова тема", slug: prefix, subject: "BULGARIAN_LANGUAGE" }, admin.headers);
    await setLearningPublication({ kind: "topic", id: topic.id, publish: true }, admin.headers);
    const draft = (imageId: string) => ({
      prompt: `${prefix} Кой е на портрета?`, subject: "BULGARIAN_LANGUAGE", type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE", maximumPoints: 1,
      explanation: "Обяснение.", acceptedAnswers: ["Тест Тестов"], topicIds: [topic.id], imageId,
      provenance: { origin: "ORIGINAL", editorName: "Тестов редактор", reviewStatus: "REVIEWED" },
    });

    const revealing = await uploaded({ alt: "Портрет на Тестов" });
    const saved = await saveQuestionDraft(draft(revealing.id), admin.headers);
    await expect(setQuestionPublication({ id: saved.id, publish: true }, admin.headers)).rejects.toMatchObject({ fields: { "image-reveals-answer": [expect.any(String)] } });

    const first = await uploaded({ alt: "Портрет на мъж" });
    const { updatedAt } = await saveQuestionDraft({ ...draft(first.id), id: saved.id, expectedUpdatedAt: saved.updatedAt.toISOString() }, admin.headers);
    expect(updatedAt).toBeInstanceOf(Date);
    await setQuestionPublication({ id: saved.id, publish: true }, admin.headers);

    const attempt = await startPractice({ topicIds: [topic.id] }, database);
    const before = await readAttempt(attempt, database);
    expect(before.questions[0]?.image).toEqual({ id: first.id, width: 60, height: 30, alt: "Портрет на мъж" });
    expect(JSON.stringify(before)).not.toContain("PRIVATE_");
    const answered = await saveAttemptAnswer(attempt, { answer: { questionId: saved.id, type: "short-response", text: "не знам" }, expectedRevision: 0 }, database);
    expect(answered.image).toMatchObject({ credit: first.credit, licence: "CC0" });

    const unpublished = await setQuestionPublication({ id: saved.id, publish: false }, admin.headers);
    const second = await uploaded({ alt: "Друг портрет" });
    await saveQuestionDraft({ ...draft(second.id), id: saved.id, expectedUpdatedAt: unpublished.updatedAt.toISOString() }, admin.headers);
    expect((await readQuestionForEditor(saved.id, admin.headers))?.image?.id).toBe(second.id);
    expect((await finishAttempt(attempt, database)).questions[0]?.image?.id).toBe(first.id);
    expect((await read(first.id)).status).toBe(200);
  });

  it("refuses an image that does not exist", async () => {
    await expect(saveQuestionDraft({
      prompt: `${prefix} без картина`, subject: "BULGARIAN_LANGUAGE", type: "EXTENDED_RESPONSE", assessmentMode: "SELF_REVIEW", imageId: randomUUID(),
    }, admin.headers)).rejects.toMatchObject({ code: "invalid", fields: { imageId: [expect.any(String)] } });
  });
});
