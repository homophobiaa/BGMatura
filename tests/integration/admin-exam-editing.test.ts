import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestAdmin } from "../fixtures/admin-session";
import { GET as searchQuestionsRoute } from "@/app/api/admin/questions/route";
import { AdminAuthorizationError } from "@/features/admin/server/authorization";
import { listExamConfigurationChoices, listExams, readExamForEditor, readExamForPreview } from "@/features/admin/server/exam-editing";
import { examListPageSize } from "@/features/admin/exam-list-filters";
import { getDatabase } from "@/server/database";

const database = getDatabase();
const prefix = `admin-exams-${randomUUID()}`;
const session = `Сесия ${prefix}`;
const filters = { query: prefix, status: "all", targetYear: null, page: 1 } as const;
let admin: Awaited<ReturnType<typeof createTestAdmin>>;
let topicId: string;
let shortId: string;
let choiceId: string;
let configurationId: string;
let invalidConfigurationId: string;
let readyExamId: string;
let incompleteExamId: string;

const blueprint = {
  formatVersion: 1, sources: ["https://example.test/blueprint.pdf"], checkedOn: "2026-12-01",
  reviewer: "PRIVATE_REVIEWER", gaps: ["PRIVATE_GAP"], passingPoints: null,
  sections: [
    { durationMinutes: 20, tasks: [{ type: "MULTIPLE_CHOICE", count: 1, points: 1 }] },
    { durationMinutes: 40, tasks: [{ type: "SHORT_RESPONSE", count: 1, points: 2.5 }] },
  ],
};

beforeAll(async () => {
  admin = await createTestAdmin(database);
  topicId = (await database.topic.create({ data: { title: `${prefix} тема`, slug: prefix, subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED" } })).id;
  const provenance = { create: { origin: "ORIGINAL", editorName: "Тестов редактор", reviewStatus: "REVIEWED", reviewedAt: new Date(), reviewedBy: "fixture" } } as const;
  const choice = await database.question.create({ data: {
    subject: "BULGARIAN_LANGUAGE", type: "MULTIPLE_CHOICE", assessmentMode: "OBJECTIVE", prompt: `${prefix} Избери вярното.`,
    maximumPoints: 1, explanation: "PRIVATE_EXPLANATION", provenance,
    options: { create: [{ text: "грешно", position: 0 }, { text: "вярно", position: 1 }] },
  }, include: { options: true } });
  const correct = choice.options.find(({ text }) => text === "вярно");
  if (!correct) throw new Error("Fixture option is missing");
  await database.question.update({ where: { id: choice.id }, data: { correctOptionId: correct.id, status: "PUBLISHED" } });
  choiceId = choice.id;
  shortId = (await database.question.create({ data: {
    subject: "BULGARIAN_LANGUAGE", status: "PUBLISHED", type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE", prompt: `${prefix} Напиши думата.`,
    maximumPoints: 2, explanation: "PRIVATE_SHORT_EXPLANATION", acceptedAnswers: ["PRIVATE_ANSWER"], provenance,
  } })).id;
  await database.questionTopic.createMany({ data: [choiceId, shortId].map((questionId) => ({ questionId, topicId, subject: "BULGARIAN_LANGUAGE" })) });

  configurationId = (await database.examConfiguration.create({ data: { targetYear: 2094, session, version: 1, verification: "CONDITIONAL", blueprint } })).id;
  invalidConfigurationId = (await database.examConfiguration.create({ data: { targetYear: 2095, session, version: 1, verification: "CONDITIONAL", blueprint: { formatVersion: 99 } } })).id;
  readyExamId = (await database.exam.create({ data: {
    title: `${prefix} готова`, description: "Описание", classification: "ORIGINAL", configurationId, status: "PUBLISHED",
    questions: { create: [{ questionId: choiceId, position: 0, points: 1 }, { questionId: shortId, position: 1, points: 2.5 }] },
  } })).id;
  incompleteExamId = (await database.exam.create({ data: {
    title: `${prefix} непълна`, description: "", classification: "ADAPTED", configurationId: invalidConfigurationId,
    questions: { create: [{ questionId: shortId, position: 0, points: 2 }] },
  } })).id;
  for (let index = 0; index < examListPageSize; index++) {
    await database.exam.create({ data: { title: `${prefix} чернова ${index}`, description: "", classification: "ORIGINAL", configurationId } });
  }
});

afterAll(async () => {
  await database.exam.deleteMany({ where: { title: { startsWith: prefix } } });
  await database.examConfiguration.deleteMany({ where: { session } });
  await database.question.updateMany({ where: { id: { in: [choiceId, shortId] } }, data: { status: "DRAFT", correctOptionId: null } });
  await database.question.deleteMany({ where: { id: { in: [choiceId, shortId] } } });
  await database.topic.delete({ where: { id: topicId } });
  await admin.cleanup();
});

describe("admin exam reads", () => {
  it("require an admin session", async () => {
    await expect(listExams(filters, new Headers())).rejects.toBeInstanceOf(AdminAuthorizationError);
    await expect(listExamConfigurationChoices(new Headers())).rejects.toBeInstanceOf(AdminAuthorizationError);
    await expect(readExamForEditor(readyExamId, new Headers())).rejects.toBeInstanceOf(AdminAuthorizationError);
    await expect(readExamForPreview(readyExamId, new Headers())).rejects.toBeInstanceOf(AdminAuthorizationError);
    const response = await searchQuestionsRoute(new Request(`http://127.0.0.1/api/admin/questions?q=${encodeURIComponent(prefix)}`));
    expect(response.status).toBe(401);
  });

  it("describe configurations with their blueprint positions and keep invalid ones visible", async () => {
    const choices = (await listExamConfigurationChoices(admin.headers)).filter((choice) => choice.session === session);
    expect(choices.map(({ id }) => id)).toEqual([invalidConfigurationId, configurationId]);
    expect(choices[1]).toMatchObject({
      valid: true, targetYear: 2094, version: 1, verification: "CONDITIONAL", durationMinutes: 60, maximumPoints: 3.5, passingPoints: null,
      slots: [{ sectionIndex: 0, type: "MULTIPLE_CHOICE", points: 1 }, { sectionIndex: 1, type: "SHORT_RESPONSE", points: 2.5 }],
      sources: ["https://example.test/blueprint.pdf"], checkedOn: "2026-12-01", reviewer: "PRIVATE_REVIEWER", gaps: ["PRIVATE_GAP"],
    });
    expect(choices[0]).toMatchObject({ valid: false, slots: [], sections: [] });
  });

  it("search, filter by status and target year, paginate and report readiness", async () => {
    const first = await listExams(filters, admin.headers);
    expect(first.total).toBe(examListPageSize + 2);
    expect(first.pageCount).toBe(2);
    expect(first.items).toHaveLength(examListPageSize);
    expect(first.targetYears).toEqual(expect.arrayContaining([2094, 2095]));
    const beyond = await listExams({ ...filters, page: 99 }, admin.headers);
    expect(beyond.page).toBe(2);
    expect(beyond.items).toHaveLength(2);

    const published = await listExams({ ...filters, status: "PUBLISHED" }, admin.headers);
    expect(published.items.map(({ id }) => id)).toEqual([readyExamId]);
    expect(published.items[0]).toMatchObject({ questionCount: 2, blueprintTaskCount: 2, configuration: { targetYear: 2094, session, version: 1 } });
    expect(published.items[0]?.readiness).toEqual({});

    const byYear = await listExams({ ...filters, query: prefix.toUpperCase(), targetYear: 2095 }, admin.headers);
    expect(byYear.items.map(({ id }) => id)).toEqual([incompleteExamId]);
    expect(byYear.items[0]?.blueprintTaskCount).toBeNull();
    expect(byYear.items[0]?.readiness).toMatchObject({
      configurationId: ["Select a valid reviewed or conditional exam configuration."],
      description: ["Add an exam description."],
      attribution: ["Attribute the source of the exam."],
    });
  });

  it("read the editor state without answer keys and flag bank questions edited after the exam", async () => {
    const before = await readExamForEditor(readyExamId, admin.headers);
    expect(before).toMatchObject({
      id: readyExamId, status: "PUBLISHED",
      state: { title: `${prefix} готова`, classification: "ORIGINAL", attribution: "", configurationId, questions: [
        { points: "1", question: { id: choiceId, type: "MULTIPLE_CHOICE", status: "PUBLISHED", topics: [`${prefix} тема`], maximumPoints: 1, changedSinceExamSave: false } },
        { points: "2,5", question: { id: shortId, type: "SHORT_RESPONSE", changedSinceExamSave: false } },
      ] },
    });
    expect(before?.readiness).toEqual({});
    expect(JSON.stringify(before)).not.toMatch(/PRIVATE_ANSWER|PRIVATE_EXPLANATION|correctOptionId/);

    await database.question.update({ where: { id: shortId }, data: { explanation: "PRIVATE_SHORT_EXPLANATION (обновено)" } });
    const after = await readExamForEditor(readyExamId, admin.headers);
    expect(after?.state.questions.map(({ question }) => question.changedSinceExamSave)).toEqual([false, true]);
    expect(await readExamForEditor(randomUUID(), admin.headers)).toBeNull();
  });

  it("preview the saved exam with the student projection and the editor-only key", async () => {
    const preview = await readExamForPreview(readyExamId, admin.headers);
    expect(preview).toMatchObject({ title: `${prefix} готова`, objectiveMaximumPoints: 3.5, writtenCount: 0 });
    expect(preview?.readiness).toEqual({});
    expect(preview?.questions[0]).toEqual({
      question: { id: choiceId, type: "multiple-choice", prompt: `${prefix} Избери вярното.`, options: [expect.objectContaining({ text: "грешно" }), expect.objectContaining({ text: "вярно" })] },
      passages: [], image: null, points: 1, assessmentMode: "OBJECTIVE", status: "PUBLISHED", sectionIndex: 0,
      correctOptionText: "вярно", acceptedAnswers: [], caseSensitive: false, explanation: "PRIVATE_EXPLANATION", referenceGuidance: "",
    });
    expect(Object.keys(preview?.questions[0]?.question ?? {})).toEqual(["id", "type", "prompt", "options"]);
    expect(preview?.questions[1]).toMatchObject({ question: { type: "short-response" }, sectionIndex: 1, acceptedAnswers: ["PRIVATE_ANSWER"] });
  });

  it("search the bank for the picker with summaries only", async () => {
    const response = await searchQuestionsRoute(new Request(`http://127.0.0.1/api/admin/questions?q=${encodeURIComponent(prefix)}&type=SHORT_RESPONSE&status=PUBLISHED&topic=${topicId}`, { headers: admin.headers }));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const body = await response.json() as { record: { items: unknown[]; total: number } };
    expect(body.record.total).toBe(1);
    expect(body.record.items[0]).toMatchObject({ id: shortId, type: "SHORT_RESPONSE", status: "PUBLISHED", maximumPoints: 2, topics: [`${prefix} тема`] });
    expect(JSON.stringify(body)).not.toMatch(/PRIVATE_ANSWER|PRIVATE_SHORT_EXPLANATION/);
  });
});
