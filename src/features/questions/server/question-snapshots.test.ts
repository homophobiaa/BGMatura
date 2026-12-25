import { describe, expect, it, vi } from "vitest";

import { InvalidQuestionDefinitionError } from "./grading-errors";
import { readQuestionSnapshot } from "./question-snapshots";

vi.mock("server-only", () => ({}));

const image = { id: "i", width: 40, height: 20, alt: "Портрет", credit: "Тестов автор", licence: "CC0" };

const choiceDefinition = {
  id: "question-1",
  type: "multiple-choice",
  prompt: "Кой е авторът на „Под игото“?",
  options: [
    { id: "a", text: "Иван Вазов" },
    { id: "b", text: "Пейо Яворов" },
  ],
  assessment: { mode: "objective", maximumPoints: 2, explanation: "Иван Вазов.", correctOptionId: "a" },
};

function snapshotWith(content: Record<string, unknown>, formatVersion = 4) {
  const added = { ...(formatVersion >= 3 ? { passages: [] } : {}), ...(formatVersion >= 4 ? { image: null } : {}) };
  return { formatVersion, content: { formatVersion, subject: "LITERATURE", source: null, ...added, ...content } };
}

describe("readQuestionSnapshot", () => {
  it("reads a multiple-choice snapshot into a definition", () => {
    const view = readQuestionSnapshot(snapshotWith({ definition: choiceDefinition }));

    expect(view.subject).toBe("LITERATURE");
    expect(view.source).toBeNull();
    expect(view.definition).toEqual(choiceDefinition);
  });

  it("reads objective and written short-response snapshots", () => {
    const objective = {
      id: "q",
      type: "short-response",
      prompt: "Автор?",
      assessment: { mode: "objective", maximumPoints: 1, explanation: "Вазов.", acceptedAnswers: ["Иван Вазов"], caseSensitive: true },
    };
    const written = {
      id: "q",
      type: "short-response",
      prompt: "Обяснете.",
      assessment: { mode: "self-review", referenceGuidance: "Насоки" },
    };

    expect(readQuestionSnapshot(snapshotWith({ definition: objective })).definition).toEqual(objective);
    expect(readQuestionSnapshot(snapshotWith({ definition: written })).definition).toEqual(written);
  });

  it("returns the captured passages, and none for the versions that predate them", () => {
    const stored = { id: "p", title: "Тестов текст", attribution: null,
      content: { version: 1, blocks: [{ type: "paragraph", content: [{ type: "text", text: "Синтетичен текст." }] }] } };

    expect(readQuestionSnapshot(snapshotWith({ definition: choiceDefinition, passages: [{ ...stored, image }] })).passages).toEqual([{ ...stored, image }]);
    expect(readQuestionSnapshot(snapshotWith({ definition: choiceDefinition, passages: [stored] }, 3)).passages).toEqual([{ ...stored, image: null }]);
    expect(readQuestionSnapshot(snapshotWith({ definition: choiceDefinition }, 1)).passages).toEqual([]);
    expect(readQuestionSnapshot(snapshotWith({ definition: choiceDefinition }, 2)).passages).toEqual([]);
  });

  it("returns the captured image, and none for the versions that predate images", () => {
    expect(readQuestionSnapshot(snapshotWith({ definition: choiceDefinition, image })).image).toEqual(image);
    for (const version of [1, 2, 3]) expect(readQuestionSnapshot(snapshotWith({ definition: choiceDefinition }, version)).image).toBeNull();
    expect(() => readQuestionSnapshot(snapshotWith({ definition: choiceDefinition, image: null }, 3))).toThrow(InvalidQuestionDefinitionError);
    expect(() => readQuestionSnapshot(snapshotWith({ definition: choiceDefinition, image: { ...image, sourceNote: "частно" } }))).toThrow(InvalidQuestionDefinitionError);
  });

  it("refuses passages that do not fit the version or carry extra data", () => {
    const passage = { id: "p", title: "Тестов текст", attribution: null, image: null, content: { version: 1, blocks: [] }, answers: ["а"] };

    expect(() => readQuestionSnapshot(snapshotWith({ definition: choiceDefinition, passages: [] }, 2))).toThrow(InvalidQuestionDefinitionError);
    expect(() => readQuestionSnapshot(snapshotWith({ definition: choiceDefinition, passages: undefined }))).toThrow(InvalidQuestionDefinitionError);
    expect(() => readQuestionSnapshot(snapshotWith({ definition: choiceDefinition, passages: [passage] }))).toThrow(InvalidQuestionDefinitionError);
  });

  it("reads version 1 snapshots, whose short responses were graded ignoring case", () => {
    const assessment = { mode: "objective", maximumPoints: 1, explanation: "Вазов.", acceptedAnswers: ["Иван Вазов"] };
    const shortResponse = { id: "q", type: "short-response", prompt: "Автор?", assessment };

    expect(readQuestionSnapshot(snapshotWith({ definition: shortResponse }, 1)).definition).toEqual({
      ...shortResponse,
      assessment: { ...assessment, caseSensitive: false },
    });
    expect(readQuestionSnapshot(snapshotWith({ definition: choiceDefinition }, 1)).definition).toEqual(choiceDefinition);
  });

  it("refuses a short response whose case setting does not fit its version", () => {
    const assessment = { mode: "objective", maximumPoints: 1, explanation: "Вазов.", acceptedAnswers: ["Иван Вазов"] };
    const shortResponse = { id: "q", type: "short-response", prompt: "Автор?", assessment };
    const withSetting = { ...shortResponse, assessment: { ...assessment, caseSensitive: true } };

    expect(() => readQuestionSnapshot(snapshotWith({ definition: shortResponse }, 2))).toThrow(InvalidQuestionDefinitionError);
    expect(() => readQuestionSnapshot(snapshotWith({ definition: withSetting }, 1))).toThrow(InvalidQuestionDefinitionError);
  });

  it("reads written snapshots with and without a rubric", () => {
    const rubric = [{ id: "thesis", description: "Ясна теза", indicativePoints: 4 }, { id: "style", description: "Стил" }];
    const withRubric = {
      id: "q",
      type: "argumentative-writing",
      prompt: "Есе",
      assessment: { mode: "self-review", referenceGuidance: "Насоки", rubric },
    };
    const withoutRubric = { ...withRubric, type: "extended-response", assessment: { mode: "ungraded", referenceGuidance: "Насоки" } };

    expect(readQuestionSnapshot(snapshotWith({ definition: withRubric })).definition).toEqual(withRubric);
    expect(readQuestionSnapshot(snapshotWith({ definition: withoutRubric })).definition).toEqual(withoutRubric);
  });

  it("returns the public source", () => {
    const view = readQuestionSnapshot(
      snapshotWith({ definition: choiceDefinition, source: { origin: "OFFICIAL", attribution: "МОН" } }),
    );

    expect(view.source).toEqual({ origin: "OFFICIAL", attribution: "МОН" });
  });

  it("refuses a layout version it does not know", () => {
    expect(() => readQuestionSnapshot(snapshotWith({ definition: choiceDefinition }, 5))).toThrow(
      "format version 5 is not supported",
    );
  });

  it.each([
    ["an unknown field", { definition: { ...choiceDefinition, extra: true } }],
    ["a missing prompt", { definition: { ...choiceDefinition, prompt: undefined } }],
    ["a negative maximum", { definition: { ...choiceDefinition, assessment: { ...choiceDefinition.assessment, maximumPoints: -1 } } }],
    ["an unknown question type", { definition: { ...choiceDefinition, type: "essay" } }],
    ["a source with private details", { definition: choiceDefinition, source: { origin: "ADAPTED", attribution: null, editorName: "X" } }],
    ["a malformed rubric", {
      definition: {
        id: "q",
        type: "extended-response",
        prompt: "Есе",
        assessment: { mode: "self-review", referenceGuidance: "Насоки", rubric: [{ id: "a" }] },
      },
    }],
  ])("refuses a snapshot with %s", (_description, content) => {
    expect(() => readQuestionSnapshot(snapshotWith(content))).toThrow(InvalidQuestionDefinitionError);
  });
});
