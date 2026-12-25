import { describe, expect, it } from "vitest";
import { newVersion, syntheticPackage, syntheticSettings } from "../../../tests/fixtures/question-package";
import { findDuplicates } from "./duplicates";
import { mapPackage } from "./mapping";
import { PackageError, parsePackage, type RawPackage } from "./package-schema";
import { decideImport, fingerprint } from "./record-state";
import { addNote, createReport, formatImportReport } from "./report";

function problemsOf(raw: RawPackage): readonly string[] {
  try {
    parsePackage(raw);
  } catch (error) {
    if (error instanceof PackageError) return error.problems;
    throw error;
  }
  return [];
}

type Content = ReturnType<typeof syntheticPackage>;

describe("parsePackage", () => {
  it("joins questions with their keys and separates the approved part", () => {
    const { questions } = parsePackage(syntheticPackage("Тест"));
    expect(questions.map(({ id, active }) => [id, active])).toEqual([["Q1", true], ["Q2", true], ["Q3", true], ["Q4", true], ["Q5", true], ["Q6", true], ["R1", false], ["R2", false]]);
  });

  it.each<[string, (content: Content) => void, string]>([
    ["a missing key", ({ main }) => { delete main.keys.Q1; }, "Q1: no key."],
    ["a missing explanation", ({ main }) => { delete main.feedback.Q1; }, "Q1: no explanation."],
    ["a key without a question", ({ main }) => { main.keys.Q9 = main.keys.Q1; }, "Q9: a key without a question."],
    ["a key for another version", ({ main }) => { main.keys.Q1 = { version: 2, value: 0 }; }, "Q1: the key is for another version."],
    ["an explanation for another version", ({ main }) => { main.feedback.Q1 = { version: 2, explanation: "x" }; }, "Q1: the explanation is for another version."],
    ["a choice key out of range", ({ main }) => { main.keys.Q1 = { version: 1, value: 3 }; }, "Q1: the key does not point to one of the options."],
    ["a number as a short answer", ({ main }) => { main.keys.Q2 = { version: 1, value: 3 }; }, "Q2: the key of a written answer must be text."],
    ["an unknown work", ({ catalog }) => { catalog.works = []; }, "Q5: work work does not exist."],
    ["an unknown theme", ({ catalog }) => { catalog.topics = []; }, "work work: its topic does not exist."],
    ["an unknown module question", ({ catalog }) => { catalog.modules["2001-01-01"].push("Q9"); }, "module 2001-01-01: question Q9 does not exist."],
    ["a repeated id", ({ main }) => { main.questions.push(...main.questions.slice(0, 1)); }, "Q1: the id is used more than once."],
  ])("reports %s", (_name, change, problem) => {
    const content = syntheticPackage("Тест");
    change(content);
    expect(problemsOf(content)).toContain(problem);
  });

  it("refuses unknown types and fields, and never quotes the content", () => {
    const content = syntheticPackage("Тест");
    const raw: RawPackage = { ...content, main: { ...content.main,
      questions: [{ ...content.main.questions[0], type: "SECRET_TYPE" }, { ...content.main.questions[1], hint: "SECRET_HINT" }],
      keys: { Q1: { version: 1, value: ["SECRET_KEY"] }, Q2: content.main.keys.Q2 } } };
    const problems = problemsOf(raw).join("\n");
    expect(problems).toContain("Q1 (type)");
    expect(problems).toContain("Q1 key (value)");
    expect(problems).toContain("hint");
    expect(problems).not.toContain("SECRET_");
  });
});

describe("mapPackage", () => {
  const mapped = mapPackage(parsePackage(syntheticPackage("Тест")), syntheticSettings("pravopis"));
  const question = (id: string) => mapped.questions.find(({ externalId }) => externalId === id);

  it("maps each kind of answer", () => {
    expect(question("Q1")).toMatchObject({ type: "MULTIPLE_CHOICE", assessmentMode: "OBJECTIVE", correctOptionIndex: 0, maximumPoints: 1, subject: "BULGARIAN_LANGUAGE", topics: ["Правопис"] });
    expect(question("Q2")).toMatchObject({ type: "SHORT_RESPONSE", acceptedAnswers: ["SECRET_TEXT", "SECRET_OTHER"], caseSensitive: true });
    expect(question("Q3")).toMatchObject({ type: "ARGUMENTATIVE_WRITING", assessmentMode: "SELF_REVIEW", maximumPoints: null, explanation: null,
      rubric: [{ description: "Теза", indicativePoints: 3 }, { description: "Език", indicativePoints: 2 }], referenceGuidance: "SECRET_EXAMPLE\n\nSECRET_EXPLANATION Q3" });
    expect(question("Q4")).toMatchObject({ type: "EXTENDED_RESPONSE", rubric: null });
    expect(question("Q5")).toMatchObject({ subject: "LITERATURE", topics: ["theme"], works: ["work"] });
  });

  it("records the origin, never presenting an unknown source as original", () => {
    expect(question("Q1")?.provenance).toMatchObject({ origin: "ORIGINAL", attribution: "Тестов учител", reviewStatus: "UNREVIEWED" });
    expect(question("Q2")).toMatchObject({ rightsCleared: false, provenance: { origin: "OFFICIAL", attribution: "Изпит 01.01.2001 · № 2", sourceReference: "Изпит 01.01.2001 · № 2\nhttps://example.test/a" } });
    expect(question("R1")?.provenance.reviewStatus).toBe("NEEDS_REVISION");
    const unknown = mapPackage(parsePackage(syntheticPackage("Тест")), syntheticSettings("pravopis", { sources: [] }));
    expect(unknown.questions[0]).toMatchObject({ rightsCleared: false, provenance: { origin: "ADAPTED", attribution: "Авторска задача" } });
  });

  it("stores a shared text once, and a table as a table", () => {
    expect(mapped.passages.map(({ externalId }) => externalId)).toEqual(["Q3#1", "Q3#2"]);
    expect(question("Q4")?.passages).toEqual(["Q3#1"]);
    expect(mapped.passages[0]?.content.blocks).toHaveLength(2);
    expect(mapped.passages[1]).toMatchObject({ image: "assets/diagram.png", content: { blocks: [{ type: "table", rows: [["2001", "5"]] }, { type: "paragraph" }] } });
  });
});

describe("decideImport", () => {
  const desired = { state: { text: "ново" }, version: "2" };
  const stored = (text: string, changes = {}) => ({ state: { text }, importedHash: fingerprint({ text: "старо" }), sourceVersion: "1", published: false, ...changes });

  it("overwrites only a draft that is as the last import left it", () => {
    expect(decideImport(desired, undefined)).toBe("new");
    expect(decideImport(desired, stored("старо"))).toBe("changed");
    expect(decideImport(desired, stored("редактирано"))).toBe("conflict");
    expect(decideImport(desired, stored("старо", { published: true }))).toBe("conflict");
    expect(decideImport(desired, stored("старо", { importedHash: null }))).toBe("conflict");
    expect(decideImport({ ...desired, version: "1" }, stored("редактирано"))).toBe("kept");
    expect(decideImport({ state: { text: "старо" }, version: "1" }, stored("старо"))).toBe("unchanged");
  });

  it("ignores the order of keys and absent values", () => {
    expect(fingerprint({ a: 1, b: [{ c: 1, d: 2 }], e: undefined })).toBe(fingerprint({ b: [{ d: 2, c: 1 }], a: 1 }));
    expect(fingerprint([1, 2])).not.toBe(fingerprint([2, 1]));
  });
});

describe("findDuplicates", () => {
  const question = (label: string, prompt: string, materials: string[] = [], options = ["а", "б"]) => ({ label, prompt, options, materials });

  it("ignores case, punctuation and option order", () => {
    const found = findDuplicates([question("1", "Кой е той?"), question("2", "кой е ТОЙ", [], ["Б.", "а"]), question("3", "Друг въпрос")], [question("bank", "Кой е той")]);
    expect([...found]).toEqual([["1", ["2", "bank"]], ["2", ["1", "bank"]]]);
  });

  it("treats the same words about another picture as another question", () => {
    expect(findDuplicates([question("1", "Кой е той?", ["a"]), question("2", "Кой е той?", ["b"])], []).size).toBe(0);
  });
});

describe("formatImportReport", () => {
  it("counts records and lists conflicts and notes by id", () => {
    const report = createReport();
    report.records.push({ kind: "question", decision: "new", id: "Q1" }, { kind: "question", decision: "conflict", id: "Q2" });
    addNote(report, "Бележка", "Q3");
    const text = formatImportReport(report);
    expect(text).toMatch(/questions +1 +0 +0 +0 +1/);
    expect(text).toContain("question Q2");
    expect(text).toContain("Бележка (1):\n  Q3");
  });
});

it("the version helper keeps a synthetic package valid", () => {
  const content = syntheticPackage("Тест");
  newVersion(content, "Q1", { prompt: "ново" });
  expect(problemsOf(content)).toEqual([]);
});
