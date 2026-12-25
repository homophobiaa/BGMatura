import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestAdmin, createTestStudent } from "../fixtures/admin-session";
import { withDatabaseFixture } from "./fixtures";
import type { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import { POST as passageCommand } from "@/app/api/admin/passages/route";
import { AdminAuthorizationError } from "@/features/admin/server/authorization";
import { listPassages, readPassageForEditor } from "@/features/admin/server/passage-editing";
import { finishAttempt, readAttempt, saveAttemptAnswer } from "@/features/attempts/server/session";
import { startPractice } from "@/features/attempts/server/start";
import { setLearningPublication } from "@/features/learning/server/publication";
import { savePassageDraft, setPassagePublication } from "@/features/passages/server/passage-editorial";
import { findPracticeTopic } from "@/features/practice/server/practice-topics";
import { saveQuestionDraft } from "@/features/questions/server/question-drafts";
import { setQuestionPublication } from "@/features/questions/server/question-status";
import { saveTopicDraft } from "@/features/topics/server/topic-drafts";

const database = getDatabase();
const prefix = `passage-${randomUUID()}`;
const origin = "http://127.0.0.1:3102";
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let student: Awaited<ReturnType<typeof createTestStudent>>;

const content = (text: string) => ({ version: 1 as const, blocks: [{ type: "paragraph" as const, content: [{ type: "text" as const, text }] }] });
const reviewed = { origin: "ORIGINAL", editorName: "Тестов редактор", reviewStatus: "REVIEWED" } as const;
const passageInput = (title: string, text = "Синтетичен текст.") => ({
  title: `${prefix} ${title}`, subject: "BULGARIAN_LANGUAGE", content: content(text),
  provenance: { ...reviewed, attribution: "Публичен източник", sourceReference: "PRIVATE_REFERENCE", reviewNotes: "PRIVATE_NOTES" },
});

async function publishedPassage(title: string, text?: string) {
  const { id } = await savePassageDraft(passageInput(title, text), admin.headers);
  await setPassagePublication({ id, publish: true }, admin.headers);
  return id;
}

const questionInput = (prompt: string, topicId: string, passageIds: string[]) => ({
  prompt: `${prefix} ${prompt}`, subject: "BULGARIAN_LANGUAGE", type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE",
  maximumPoints: 1, explanation: "Обяснение.", acceptedAnswers: ["да"], topicIds: [topicId], passageIds, provenance: reviewed,
});

async function publishedQuestion(prompt: string, topicId: string, passageIds: string[]) {
  const { id } = await saveQuestionDraft(questionInput(prompt, topicId, passageIds), admin.headers);
  await setQuestionPublication({ id, publish: true }, admin.headers);
  return id;
}

async function publishedTopic() {
  const { id } = await saveTopicDraft({ title: "Тестова тема", slug: `${prefix}-${randomUUID()}`, subject: "BULGARIAN_LANGUAGE" }, admin.headers);
  await setLearningPublication({ kind: "topic", id, publish: true }, admin.headers);
  return id;
}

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
  await database.passage.deleteMany({ where: { title: { startsWith: prefix } } });
  await database.topic.deleteMany({ where: { slug: { startsWith: prefix } } });
  await student.cleanup();
  await admin.cleanup();
});

describe("passage constraints", () => {
  const passage = { title: "Тест", subject: "LITERATURE", content: content("Тест") } satisfies Prisma.PassageUncheckedCreateInput;
  const question = { subject: "LITERATURE", type: "ARGUMENTATIVE_WRITING", assessmentMode: "SELF_REVIEW", referenceGuidance: "", prompt: "Тест" } as const;

  const rejected: [string, Partial<Prisma.PassageUncheckedCreateInput>, string][] = [
    ["a blank title", { title: " " }, "Passage_title_nonblank"],
    ["content that is not a document", { content: [] }, "Passage_content_object"],
    ["an external ID without a source", { externalId: "T-1", sourceVersion: "1" }, "Passage_source_identity"],
    ["a review without a reviewer", { reviewStatus: "REVIEWED" }, "Passage_review_state"],
    ["a needed revision without notes", { reviewStatus: "NEEDS_REVISION" }, "Passage_review_state"],
  ];
  it.each(rejected)("reject %s", async (_name, fields, constraint) => {
    await withDatabaseFixture(async (transaction) => {
      await expect(transaction.passage.create({ data: { ...passage, ...fields } })).rejects.toThrow(constraint);
    });
  });

  it("reject a passage of another subject", async () => {
    await withDatabaseFixture(async (transaction) => {
      const { id: passageId } = await transaction.passage.create({ data: { ...passage, subject: "BULGARIAN_LANGUAGE" } });
      const { id: questionId } = await transaction.question.create({ data: question });
      await expect(transaction.questionPassage.create({ data: { questionId, passageId, subject: "LITERATURE", position: 0 } })).rejects.toMatchObject({ code: "P2003" });
    });
  });

  it("reject two passages in one position", async () => {
    await withDatabaseFixture(async (transaction) => {
      const { id: questionId } = await transaction.question.create({ data: question });
      const first = await transaction.passage.create({ data: passage });
      const second = await transaction.passage.create({ data: passage });
      await transaction.questionPassage.create({ data: { questionId, passageId: first.id, subject: "LITERATURE", position: 0 } });
      await expect(transaction.questionPassage.create({ data: { questionId, passageId: second.id, subject: "LITERATURE", position: 0 } })).rejects.toMatchObject({ code: "P2002" });
    });
  });

  it("keep a passage that a question uses", async () => {
    await withDatabaseFixture(async (transaction) => {
      const { id: questionId } = await transaction.question.create({ data: question });
      const { id: passageId } = await transaction.passage.create({ data: passage });
      await transaction.questionPassage.create({ data: { questionId, passageId, subject: "LITERATURE", position: 0 } });
      await expect(transaction.passage.delete({ where: { id: passageId } })).rejects.toMatchObject({ code: "P2003" });
    });
  });
});

describe("editing passages", () => {
  it("refuses visitors and students everywhere", async () => {
    const id = await publishedPassage("защитен");
    for (const headers of [new Headers({ origin }), student.headers]) {
      for (const body of [{ operation: "save", draft: passageInput("чужд") }, { operation: "unpublish", id }]) {
        const response = await passageCommand(new Request(`${origin}/api/admin/passages`, { method: "POST", headers, body: JSON.stringify(body) }));
        expect(response.status).toBe(401);
      }
      await expect(readPassageForEditor(id, headers)).rejects.toBeInstanceOf(AdminAuthorizationError);
      await expect(listPassages({ query: "", page: 1 }, headers)).rejects.toBeInstanceOf(AdminAuthorizationError);
    }
    expect((await database.passage.findUniqueOrThrow({ where: { id } })).status).toBe("PUBLISHED");
    expect(await database.passage.count({ where: { title: `${prefix} чужд` } })).toBe(0);
  });

  it("refuses raw HTML", async () => {
    const draft = { ...passageInput("html"), content: { version: 1, blocks: [{ type: "html", html: "<p>х</p>" }] } };
    await expect(savePassageDraft(draft, admin.headers)).rejects.toMatchObject({ code: "invalid" });
  });

  it("publishes only a complete, reviewed passage", async () => {
    const draft = { ...passageInput("незавършен"), content: { version: 1, blocks: [] }, provenance: { origin: "ADAPTED" } };
    const { id, updatedAt } = await savePassageDraft(draft, admin.headers);
    await expect(setPassagePublication({ id, publish: true }, admin.headers)).rejects.toMatchObject({
      code: "invalid", fields: { content: [expect.any(String)], provenance: [expect.any(String), expect.any(String), expect.any(String)] },
    });
    await savePassageDraft({ ...passageInput("незавършен"), id, expectedUpdatedAt: updatedAt.toISOString() }, admin.headers);
    expect((await setPassagePublication({ id, publish: true }, admin.headers)).status).toBe("PUBLISHED");
    expect(await readPassageForEditor(id, admin.headers)).toMatchObject({ provenance: { reviewStatus: "REVIEWED", sourceReference: "PRIVATE_REFERENCE" } });
  });

  it("refuses to edit a published passage or change the subject of a used one", async () => {
    const id = await publishedPassage("използван");
    await saveQuestionDraft(questionInput("чернова", await publishedTopic(), [id]), admin.headers);
    await expect(savePassageDraft({ ...passageInput("използван"), id, expectedUpdatedAt: new Date().toISOString() }, admin.headers)).rejects.toMatchObject({ code: "unpublish-required" });
    const { updatedAt } = await setPassagePublication({ id, publish: false }, admin.headers);
    await expect(savePassageDraft({ ...passageInput("използван"), subject: "LITERATURE", id, expectedUpdatedAt: updatedAt.toISOString() }, admin.headers)).rejects.toMatchObject({ code: "linked" });
  });

  it("refuses to publish a question before its passage, or to link one of another subject", async () => {
    const topicId = await publishedTopic();
    const draftPassage = await savePassageDraft(passageInput("чернова"), admin.headers);
    const question = await saveQuestionDraft(questionInput("с чернова", topicId, [draftPassage.id]), admin.headers);
    await expect(setQuestionPublication({ id: question.id, publish: true }, admin.headers)).rejects.toMatchObject({ fields: { passageIds: [expect.any(String)] } });
    const literature = await savePassageDraft({ ...passageInput("литература"), subject: "LITERATURE" }, admin.headers);
    await expect(saveQuestionDraft(questionInput("друг предмет", topicId, [literature.id]), admin.headers)).rejects.toMatchObject({ code: "invalid" });
  });
});

describe("passages in an attempt", () => {
  it("are grouped, shared once, free of private data and unchanged by later edits", async () => {
    const topicId = await publishedTopic();
    const first = await publishedPassage("първи", "Първоначален текст.");
    const second = await publishedPassage("втори");
    const together = await publishedQuestion("един", topicId, [second, first]);
    const alone = await publishedQuestion("два", topicId, []);
    const again = await publishedQuestion("три", topicId, [second, first]);

    const attempt = await startPractice({ topicIds: [topicId] }, database);
    const view = await readAttempt(attempt, database);
    expect(view.questions.map(({ question, passageIds }) => [question.id, passageIds])).toEqual([[together, [second, first]], [again, [second, first]], [alone, []]]);
    expect(view.passages.map(({ id }) => id)).toEqual([second, first]);
    expect(view.passages[1]).toEqual({ id: first, title: `${prefix} първи`, content: content("Първоначален текст."), attribution: "Публичен източник", image: null });
    expect(JSON.stringify(view)).not.toContain("PRIVATE_");

    const saved = await saveAttemptAnswer(attempt, { answer: { questionId: together, type: "short-response", text: "да" }, expectedRevision: 0 }, database);
    expect(saved.passageIds).toEqual([second, first]);

    const { updatedAt } = await setPassagePublication({ id: first, publish: false }, admin.headers);
    await savePassageDraft({ ...passageInput("първи", "Променен текст."), id: first, expectedUpdatedAt: updatedAt.toISOString() }, admin.headers);
    expect((await finishAttempt(attempt, database)).passages[1]?.content).toEqual(content("Първоначален текст."));

    // An unpublished passage takes its questions out of new sessions, and the catalog agrees.
    const next = await readAttempt(await startPractice({ topicIds: [topicId] }, database), database);
    expect(next.questions.map(({ question }) => question.id)).toEqual([alone]);
    expect((await findPracticeTopic(topicId, database))?.questionCount).toBe(1);

    // Publishing the edited text gives new attempts a new snapshot.
    await setPassagePublication({ id: first, publish: true }, admin.headers);
    const edited = await readAttempt(await startPractice({ topicIds: [topicId] }, database), database);
    expect(edited.passages[1]?.content).toEqual(content("Променен текст."));
  });
});
