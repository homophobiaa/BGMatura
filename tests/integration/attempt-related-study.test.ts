import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { startPractice } from "@/features/attempts/server/start";
import { finishAttempt, readAttempt, saveAttemptAnswer } from "@/features/attempts/server/session";
import { getDatabase } from "@/server/database";

const database = getDatabase();
const suffix = randomUUID();
const topicIds: string[] = [];
const questionIds: string[] = [];
const workIds: string[] = [];
const lessonIds: string[] = [];
let authorId: string;
let literatureTopicId: string;
let languageTopicId: string;

const provenance = { create: { origin: "ORIGINAL", editorName: "Fixture", reviewStatus: "REVIEWED", reviewedAt: new Date(), reviewedBy: "fixture" } } as const;

async function createQuestion(subject: "LITERATURE" | "BULGARIAN_LANGUAGE", topicId: string) {
  const question = await database.question.create({ data: {
    status: "PUBLISHED", subject, type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE",
    prompt: "Отговори.", maximumPoints: 1, explanation: "Обяснение.", acceptedAnswers: ["да"], provenance,
  } });
  questionIds.push(question.id);
  await database.questionTopic.create({ data: { questionId: question.id, topicId, subject } });
  return question.id;
}

beforeAll(async () => {
  for (const subject of ["LITERATURE", "BULGARIAN_LANGUAGE"] as const) {
    const topic = await database.topic.create({ data: { slug: `related-${subject}-${suffix}`, title: "Тема", subject, status: "PUBLISHED" } });
    topicIds.push(topic.id);
  }
  [literatureTopicId = "", languageTopicId = ""] = topicIds;
  const author = await database.author.create({ data: { slug: `related-author-${suffix}`, name: "Автор", status: "PUBLISHED", context: "Контекст." } });
  authorId = author.id;
  const literatureQuestion = await createQuestion("LITERATURE", literatureTopicId);
  await createQuestion("BULGARIAN_LANGUAGE", languageTopicId);
  for (const [index, status] of (["PUBLISHED", "DRAFT"] as const).entries()) {
    const work = await database.work.create({ data: { slug: `related-work-${index}-${suffix}`, title: `Творба ${index}`, status, authorId, genre: "разказ", summary: "Резюме." } });
    workIds.push(work.id);
    const lesson = await database.lesson.create({ data: {
      slug: `related-lesson-${index}-${suffix}`, title: `Урок ${index}`, status, topicId: languageTopicId, subject: "BULGARIAN_LANGUAGE",
      content: { version: 1, blocks: [{ type: "paragraph", content: [{ type: "text", text: "Тест." }] }] },
    } });
    lessonIds.push(lesson.id);
  }
  // Only the published work for now: a question about an unpublished work is not offered for practice at all.
  await database.questionWork.create({ data: { questionId: literatureQuestion, workId: workIds[0] ?? "" } });
});

afterAll(async () => {
  await database.attempt.deleteMany({ where: { topicId: { in: topicIds } } });
  await database.questionSnapshot.deleteMany({ where: { questionId: { in: questionIds } } });
  await database.question.deleteMany({ where: { id: { in: questionIds } } });
  await database.lesson.deleteMany({ where: { id: { in: lessonIds } } });
  await database.work.deleteMany({ where: { id: { in: workIds } } });
  await database.author.deleteMany({ where: { id: authorId } });
  await database.topic.deleteMany({ where: { id: { in: topicIds } } });
});

async function finishedRelated(topicId: string, questionId: string) {
  const attempt = await startPractice({ topicIds: [topicId] }, database);
  const active = await readAttempt(attempt, database);
  expect(active.questions[0]).not.toHaveProperty("related");
  expect(active).toMatchObject({ topicId, examId: null });
  await saveAttemptAnswer(attempt, { answer: { questionId, type: "short-response", text: "да" }, expectedRevision: 0 }, database);
  const finished = await finishAttempt(attempt, database);
  // Content linked later is read live, but an unpublished work never becomes a link.
  if (questionId === questionIds[0]) await database.questionWork.create({ data: { questionId, workId: workIds[1] ?? "" } });
  expect((await readAttempt(attempt, database)).questions[0]?.related).toEqual(finished.questions[0]?.related);
  return finished.questions[0]?.related;
}

describe("related study for finished attempts", () => {
  it("links only published works, and only once the attempt is finished", async () => {
    expect(await finishedRelated(literatureTopicId, questionIds[0] ?? "")).toEqual({
      topics: [{ id: literatureTopicId, title: "Тема", lessons: [] }],
      works: [{ slug: `related-work-0-${suffix}`, title: "Творба 0" }], lessons: [],
    });
  });

  it("links only published lessons of the question's visible topics", async () => {
    expect(await finishedRelated(languageTopicId, questionIds[1] ?? "")).toEqual({
      topics: [{ id: languageTopicId, title: "Тема", lessons: [{ slug: `related-lesson-0-${suffix}`, title: "Урок 0" }] }],
      works: [], lessons: [{ slug: `related-lesson-0-${suffix}`, title: "Урок 0" }],
    });
  });
});
