import { describe, expect, it } from "vitest";
import {
  applyBlueprintPoints, buildExamDraft, checkPositions, emptyExamState, examProblemGroups, examTotals, moveEntry, pointsProblem,
  questionIndexOf, suggestedPoints, type BlueprintSlot, type ExamQuestionEntry, type ExamQuestionSummary,
} from "./exam-draft";

function question(id: string, overrides: Partial<ExamQuestionSummary> = {}): ExamQuestionSummary {
  return {
    id, prompt: `Въпрос ${id}`, type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE", status: "PUBLISHED",
    topics: [], maximumPoints: 1, changedSinceExamSave: false, ...overrides,
  };
}

const slots: BlueprintSlot[] = [
  { sectionIndex: 0, type: "SHORT_RESPONSE", points: 2.25 },
  { sectionIndex: 1, type: "ARGUMENTATIVE_WRITING", points: 8 },
];

describe("pointsProblem", () => {
  it("accepts decimal commas and points with up to two decimals", () => {
    expect(pointsProblem("1,5")).toBeNull();
    expect(pointsProblem("2.25")).toBeNull();
    expect(pointsProblem("0")).toBeNull();
  });

  it("explains empty, negative, too precise and too large values", () => {
    expect(pointsProblem("")).toBe("Въведи точки, например 2 или 1,5.");
    expect(pointsProblem("две")).toBe("Въведи точки, например 2 или 1,5.");
    expect(pointsProblem("-1")).toBe("Точките не може да са отрицателни.");
    expect(pointsProblem("1,234")).toBe("Най-много два знака след запетаята.");
    expect(pointsProblem("10000")).toBe("Най-много 9999,99 точки.");
  });
});

describe("buildExamDraft", () => {
  it("sends trimmed attribution or null, the configuration and ordered allocations", () => {
    const state = { ...emptyExamState("config"), title: "Матура", attribution: "  ", questions: [
      { question: question("a"), points: "1,5" }, { question: question("b"), points: "" },
    ] };
    expect(buildExamDraft(state)).toEqual({
      title: "Матура", description: "", classification: "ORIGINAL", attribution: null, configurationId: "config",
      questions: [{ questionId: "a", points: 1.5 }, { questionId: "b", points: null }],
    });
    expect(buildExamDraft({ ...state, attribution: " Източник " }).attribution).toBe("Източник");
  });
});

describe("blueprint positions", () => {
  const entries: ExamQuestionEntry[] = [
    { question: question("a"), points: "2,25" },
    { question: question("b", { type: "EXTENDED_RESPONSE", assessmentMode: "SELF_REVIEW", maximumPoints: null }), points: "8" },
    { question: question("c"), points: "1" },
  ];

  it("reports matches, type and points mismatches, and positions beyond the blueprint", () => {
    expect(checkPositions(entries, slots).map((check) => check.kind)).toEqual(["matches", "type-mismatch", "beyond-blueprint"]);
    const wrongPoints = [{ ...entries[0], points: "2" }] as ExamQuestionEntry[];
    expect(checkPositions(wrongPoints, slots)[0]?.kind).toBe("points-mismatch");
  });

  it("fills allocations from the blueprint and keeps the rest", () => {
    const filled = applyBlueprintPoints([{ ...entries[0], points: "9" }, entries[1], entries[2]] as ExamQuestionEntry[], slots);
    expect(filled.map(({ points }) => points)).toEqual(["2,25", "8", "1"]);
  });

  it("suggests the blueprint points first, then the question's own points", () => {
    expect(suggestedPoints(question("x"), slots[0])).toBe("2,25");
    expect(suggestedPoints(question("x", { maximumPoints: 3 }), undefined)).toBe("3");
    expect(suggestedPoints(question("x", { maximumPoints: null }), undefined)).toBe("0");
  });

  it("separates automatically graded points from written allocations without scoring them", () => {
    expect(examTotals(entries)).toEqual({ objectivePoints: 3.25, objectiveCount: 2, writtenCount: 1, writtenAllocatedPoints: 8, hasInvalidPoints: false });
    expect(examTotals([{ question: question("a"), points: "x" }])).toMatchObject({ objectivePoints: 0, hasInvalidPoints: true });
  });
});

describe("moveEntry", () => {
  it("moves one item and ignores moves outside the list", () => {
    expect(moveEntry(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(moveEntry(["a", "b"], 0, 1)).toEqual(["b", "a"]);
    expect(moveEntry(["a", "b"], 1, 2)).toEqual(["a", "b"]);
  });
});

describe("problem groups", () => {
  it("finds the question a field path refers to", () => {
    expect(questionIndexOf("questions.3")).toBe(3);
    expect(questionIndexOf("questions.3.points")).toBe(3);
    expect(questionIndexOf("questions")).toBeNull();
    expect(questionIndexOf("title")).toBeNull();
  });

  it("orders exam fields before questions and translates each message once", () => {
    expect(examProblemGroups({
      "questions.1": ["Use a published question under a published topic."],
      "questions.1.points": ["Too small: expected number to be >=0"],
      questions: ["Match the number of questions in the selected blueprint."],
      title: ["Add an exam title."],
      "questions.0": ["A linked work or author is unpublished.", "A linked work or author is unpublished."],
    })).toEqual([
      { key: "title", label: "Заглавие", messages: ["Добави заглавие."] },
      { key: "questions", label: "Въпроси", messages: ["Броят на въпросите трябва да съвпада с разпределението."] },
      { key: "questions.0", label: "Въпрос 1", messages: ["Свързано произведение или автор не е публикуван."] },
      { key: "questions.1", label: "Въпрос 2", messages: ["Използвай публикуван въпрос с публикувана тема.", "Точките не може да са отрицателни."] },
    ]);
  });
});
