import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestAdmin, createTestStudent } from "../fixtures/admin-session";
import { getDatabase } from "@/server/database";
import { GET as readRoute } from "@/app/api/attempts/[id]/route";
import { POST as questionCommand } from "@/app/api/admin/questions/route";
import { AdminAuthorizationError } from "@/features/admin/server/authorization";
import { readQuestionForEditor } from "@/features/admin/server/question-editing";
import { setLearningPublication } from "@/features/learning/server/publication";
import { saveQuestionDraft } from "@/features/questions/server/question-drafts";
import { setQuestionPublication } from "@/features/questions/server/question-status";
import { saveTopicDraft } from "@/features/topics/server/topic-drafts";
import { startPractice } from "@/features/attempts/server/start";
import { finishAttempt, readAttempt, saveAttemptAnswer, saveAttemptPosition } from "@/features/attempts/server/session";

const database = getDatabase();
const prefix = `practice-boundary-${randomUUID()}`;
const origin = "http://127.0.0.1:3102";
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let student: Awaited<ReturnType<typeof createTestStudent>>;
let topicId: string;
let otherTopicId: string;
let firstId: string;
let secondId: string;
let foreignId: string;

function questionInput(prompt: string, topic: string, accepted: string, explanation: string) {
  return {
    prompt: `${prefix} ${prompt}`, subject: "BULGARIAN_LANGUAGE", type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE",
    maximumPoints: 2, explanation, acceptedAnswers: [accepted], topicIds: [topic],
    provenance: { origin: "ORIGINAL", editorName: "Test editor", reviewStatus: "REVIEWED" },
  };
}

async function publishedTopic() {
  const topic = await saveTopicDraft({ title: "Тестова тема", slug: `${prefix}-${randomUUID()}`, subject: "BULGARIAN_LANGUAGE" }, admin.headers);
  await setLearningPublication({ kind: "topic", id: topic.id, publish: true }, admin.headers);
  return topic.id;
}

async function publishedQuestion(input: ReturnType<typeof questionInput>) {
  const question = await saveQuestionDraft(input, admin.headers);
  await setQuestionPublication({ id: question.id, publish: true }, admin.headers);
  return question.id;
}

const answer = (questionId: string, text: string, expectedRevision = 0) =>
  ({ answer: { questionId, type: "short-response", text }, expectedRevision });

beforeAll(async () => {
  admin = await createTestAdmin(database);
  student = await createTestStudent(database, `${prefix}@example.test`);
  topicId = await publishedTopic();
  otherTopicId = await publishedTopic();
  firstId = await publishedQuestion({ ...questionInput("първи", topicId, "първи", "PRIVATE_FIRST_EXPLANATION") });
  secondId = await publishedQuestion({ ...questionInput("втори", topicId, "втори", "PRIVATE_SECOND_EXPLANATION") });
  foreignId = await publishedQuestion({ ...questionInput("чужд", otherTopicId, "чужд", "PRIVATE_FOREIGN_EXPLANATION") });
});

afterAll(async () => {
  const ids = [firstId, secondId, foreignId];
  await database.attempt.deleteMany({ where: { topicId: { in: [topicId, otherTopicId] } } });
  await database.questionSnapshot.deleteMany({ where: { questionId: { in: ids } } });
  await database.question.deleteMany({ where: { id: { in: ids } } });
  await database.topic.deleteMany({ where: { id: { in: [topicId, otherTopicId] } } });
  await student.cleanup();
  await admin.cleanup();
});

describe("question editor authorization", () => {
  const commands = [
    ["save", () => ({ operation: "save", draft: questionInput("не трябва", topicId, "x", "x") })],
    ["publish", () => ({ operation: "publish", id: firstId })],
    ["unpublish", () => ({ operation: "unpublish", id: firstId })],
  ] as const;

  it.each(commands)("refuses %s to a visitor and to a signed-in student, and stores nothing", async (_name, body) => {
    for (const headers of [new Headers({ origin }), student.headers]) {
      const response = await questionCommand(new Request(`${origin}/api/admin/questions`, { method: "POST", headers, body: JSON.stringify(body()) }));
      expect(response.status).toBe(401);
    }
    expect(await database.question.count({ where: { prompt: `${prefix} не трябва` } })).toBe(0);
    expect((await database.question.findUniqueOrThrow({ where: { id: firstId } })).status).toBe("PUBLISHED");
  });

  it("refuses the protected preview read to a visitor and a student", async () => {
    await expect(readQuestionForEditor(firstId, new Headers())).rejects.toBeInstanceOf(AdminAuthorizationError);
    await expect(readQuestionForEditor(firstId, student.headers)).rejects.toBeInstanceOf(AdminAuthorizationError);
  });
});

describe("practice ownership and feedback disclosure", () => {
  it("discloses a key only for the owner's answered question and refuses tampered or foreign requests", async () => {
    vi.stubEnv("SITE_URL", origin);
    try {
      const owner = await startPractice({ topicIds: [topicId] }, database);
      const stranger = await startPractice({ topicIds: [topicId] }, database);

      // Before any answer, neither the service nor the route response carries a key or explanation.
      const response = await readRoute(new NextRequest(`${origin}/api/attempts/${owner.id}`, { headers: { cookie: `bgm_attempt=${owner.token}` } }), { params: Promise.resolve({ id: owner.id }) });
      expect(response.status).toBe(200);
      const body = await response.text();
      for (const secret of ["PRIVATE_", "acceptedAnswers", "\"feedback\"", "\"evaluation\""]) expect(body).not.toContain(secret);

      // A question from another topic, an invented id, and someone else's token are all refused.
      await expect(saveAttemptAnswer(owner, answer(foreignId, "чужд"), database)).rejects.toMatchObject({ code: "invalid" });
      await expect(saveAttemptAnswer(owner, answer(randomUUID(), "първи"), database)).rejects.toMatchObject({ code: "invalid" });
      await expect(saveAttemptAnswer({ id: owner.id, token: stranger.token }, answer(firstId, "първи"), database)).rejects.toMatchObject({ code: "not-found" });
      await expect(saveAttemptPosition({ id: owner.id, token: stranger.token }, { position: 1, expectedPosition: 0 }, database)).rejects.toMatchObject({ code: "not-found" });
      await expect(finishAttempt({ id: owner.id, token: stranger.token }, database)).rejects.toMatchObject({ code: "not-found" });

      const saved = await saveAttemptAnswer(owner, answer(firstId, "първи"), database);
      expect(saved).toMatchObject({ correct: true, feedback: { explanation: "PRIVATE_FIRST_EXPLANATION" } });
      expect(JSON.stringify(saved)).not.toContain("PRIVATE_SECOND_EXPLANATION");

      const view = await readAttempt(owner, database);
      const [first, second] = view.questions;
      expect(first).toMatchObject({ feedback: { explanation: "PRIVATE_FIRST_EXPLANATION" } });
      expect(second).not.toHaveProperty("feedback");
      expect(second).not.toHaveProperty("evaluation");
      expect(JSON.stringify(await readAttempt(stranger, database))).not.toContain("PRIVATE_");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe("unpublishing a question", () => {
  it("removes it from new practice without changing a finished practice result", async () => {
    const attempt = await startPractice({ topicIds: [topicId] }, database);
    await saveAttemptAnswer(attempt, answer(firstId, "първи"), database);
    await saveAttemptAnswer(attempt, answer(secondId, "грешно"), database);
    const before = await finishAttempt(attempt, database);
    expect(before.result).toMatchObject({ correct: 1, incorrect: 1, earnedPoints: 2, objectiveMaximumPoints: 4 });

    for (const id of [firstId, secondId]) {
      const draft = await setQuestionPublication({ id, publish: false }, admin.headers);
      await saveQuestionDraft({
        ...questionInput("променен", topicId, "друго", "PRIVATE_CHANGED_EXPLANATION"),
        id, expectedUpdatedAt: draft.updatedAt.toISOString(), maximumPoints: 9,
      }, admin.headers);
    }

    await expect(startPractice({ topicIds: [topicId] }, database)).rejects.toMatchObject({ code: "no-questions" });
    const after = await readAttempt(attempt, database);
    expect(after.result).toEqual(before.result);
    expect(after.questions.map(({ question }) => question.prompt)).toEqual([`${prefix} първи`, `${prefix} втори`]);
    expect(after.questions[0]).toMatchObject({ correct: true, feedback: { explanation: "PRIVATE_FIRST_EXPLANATION", acceptedAnswers: ["първи"] } });
    expect(JSON.stringify(after)).not.toContain("PRIVATE_CHANGED_EXPLANATION");
  });
});
