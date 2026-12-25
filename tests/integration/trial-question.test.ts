import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";

import type { Prisma } from "@/generated/prisma/client";
import { findTrialQuestion, gradeTrialAnswer } from "@/features/home/server/trial-question";
import { withDatabaseFixture } from "./fixtures";

async function createQuestion(database: Prisma.TransactionClient, topicId: string, status: "DRAFT" | "PUBLISHED") {
  const [right, wrong] = [randomUUID(), randomUUID()];
  const question = await database.question.create({ data: {
    subject: "LITERATURE", type: "MULTIPLE_CHOICE", assessmentMode: "OBJECTIVE", prompt: "Тестов въпрос?", maximumPoints: 1, explanation: "Само тестови данни.",
    options: { create: [{ id: right, text: "Верен", position: 0 }, { id: wrong, text: "Грешен", position: 1 }] },
  } });
  await database.questionTopic.create({ data: { questionId: question.id, topicId, subject: "LITERATURE" } });
  await database.question.update({ where: { id: question.id }, data: { correctOptionId: right, status } });
  return { questionId: question.id, right, wrong };
}

it("shows a published question without its answer, and grades it on the server", async () => {
  await withDatabaseFixture(async (database) => {
    const topic = await database.topic.create({ data: { title: "Тестова тема", slug: `fixture-${randomUUID()}`, subject: "LITERATURE", status: "PUBLISHED" } });
    const { questionId, right, wrong } = await createQuestion(database, topic.id, "PUBLISHED");

    const shown = await findTrialQuestion(database);
    expect(Object.keys(shown ?? {}).sort()).toEqual(["id", "options", "prompt", "type"]);
    for (const option of shown?.options ?? []) expect(Object.keys(option).sort()).toEqual(["id", "text"]);

    expect(await gradeTrialAnswer({ questionId, selectedOptionId: right }, database)).toEqual({ correct: true, correctOptionId: right, explanation: "Само тестови данни." });
    expect(await gradeTrialAnswer({ questionId, selectedOptionId: wrong }, database)).toMatchObject({ correct: false, correctOptionId: right });
  });
});

it("reveals nothing about drafts, hidden topics or options of another question", async () => {
  await withDatabaseFixture(async (database) => {
    const topic = await database.topic.create({ data: { title: "Тестова тема", slug: `fixture-${randomUUID()}`, subject: "LITERATURE", status: "PUBLISHED" } });
    const hiddenTopic = await database.topic.create({ data: { title: "Скрита тема", slug: `fixture-${randomUUID()}`, subject: "LITERATURE" } });
    const draft = await createQuestion(database, topic.id, "DRAFT");
    const hidden = await createQuestion(database, hiddenTopic.id, "PUBLISHED");
    const published = await createQuestion(database, topic.id, "PUBLISHED");
    for (const input of [
      { questionId: draft.questionId, selectedOptionId: draft.right },
      { questionId: hidden.questionId, selectedOptionId: hidden.right },
      { questionId: published.questionId, selectedOptionId: draft.right },
      { questionId: published.questionId }, "not an answer",
    ]) expect(await gradeTrialAnswer(input, database)).toBeNull();
  });
});
