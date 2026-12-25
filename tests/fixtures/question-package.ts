import type { RawPackage } from "@/features/content-import/package-schema";
import type { ImportSettings } from "@/features/content-import/settings";

/**
 * An invented question package in the supplied format. Nothing in it comes from a real one: the repository is
 * public. `SECRET_` marks every answer, so a test can check that no report shows one.
 */
export function syntheticPackage(prefix: string) {
  const question = (id: string, fields: Record<string, unknown>) => ({ id, version: 1, section: "Правопис", prompt: `${prefix} условие ${id}`, points: 1, source: "Авторска задача", ...fields });
  const key = (value: unknown, fields: Record<string, unknown> = {}) => ({ version: 1, value, accepted: [], ...fields });
  const explanation = (id: string) => ({ version: 1, explanation: `SECRET_EXPLANATION ${id}` });
  // Tests remove and replace entries, so these are plain records.
  const records = (entries: Record<string, unknown>) => entries;
  const text = { title: "Текст 1", text: "Първи ред.\nВтори ред." };
  const diagram = { title: "Диаграма", image: "assets/diagram.png", table: { headers: ["Година", "Брой"], rows: [["2001", 5]] }, note: "Бележка." };

  return {
    catalog: {
      topics: [{ id: "theme", name: `${prefix} тема`, grade: 11 }],
      works: [{ id: "work", topic: "theme", title: `${prefix} творба`, author: `${prefix} автор`, genre: "разказ", period: "Период.", publication: "Публикация.",
        composition: "Композиция.", titleMeaning: "Смисъл.", focus: "първа идея; втора идея", authorInfo: "За автора.", sources: ["s1", "s2"] }],
      rules: { "Правопис": "Правило." },
      modules: { "2001-01-01": ["Q1", "Q2"] },
    },
    main: {
      questions: [
        question("Q1", { type: "choice", options: ["SECRET_A", "Б", "В"], shuffle: true }),
        question("Q2", { type: "exact", options: [], caseSensitive: true, source: "Изпит 01.01.2001 · № 2", sourceUrls: ["https://example.test/a"] }),
        question("Q3", { type: "manual", options: [], points: 5, docs: [text, diagram] }),
        question("Q4", { type: "manual", options: [], points: 2, docs: [text] }),
        question("Q5", { type: "choice", options: ["да", "не"], section: "Литература", topics: ["theme"], works: ["work"] }),
        question("Q6", { type: "exact", options: [], image: "assets/portrait.png", section: "Литература", topics: ["theme"], works: ["work"] }),
      ],
      keys: records({ Q1: key(0), Q2: key("SECRET_TEXT", { accepted: ["SECRET_OTHER"] }), Q3: key({ example: "SECRET_EXAMPLE", rubric: [{ label: "Теза", points: 3 }, { label: "Език", points: 2 }] }),
        Q4: key("SECRET_GUIDANCE"), Q5: key(1), Q6: key("SECRET_NAME") }),
      feedback: records(Object.fromEntries(["Q1", "Q2", "Q3", "Q4", "Q5", "Q6"].map((id) => [id, explanation(id)]))),
    },
    additional: {
      questions: [question("R1", { type: "choice", options: ["да", "не"], status: "rewrite" }), question("R2", { type: "manual", options: [], status: "review" })],
      keys: records({ R1: key(0), R2: key("SECRET_REVIEW", { rubricNote: "SECRET_NOTE" }) }),
      feedback: records({ R1: explanation("R1"), R2: explanation("R2") }),
    },
  } satisfies RawPackage;
}

export function syntheticSettings(sectionTopicSlug: string, changes: Partial<ImportSettings> = {}): ImportSettings {
  return {
    title: "Тестов пакет", receivedOn: "2001-01-01", authorName: "Тестов учител", literatureSection: "Литература",
    sectionTopics: { "Правопис": sectionTopicSlug },
    sources: [{ startsWith: "Авторска", origin: "ORIGINAL", rightsCleared: true }, { startsWith: "Изпит", origin: "OFFICIAL", rightsCleared: false }],
    images: { "assets/diagram.png": { alt: "Тестова диаграма", credit: "Тестов автор", licence: "CC0" } },
    argumentativeWriting: ["Q3"], acceptedDuplicates: [], approval: { by: "Тестов учител", on: "2001-02-03" }, ...changes,
  };
}

/** Raises the version of one question together with its key and explanation, as the package's rules require. */
export function newVersion(content: ReturnType<typeof syntheticPackage>, id: string, changes: Record<string, unknown> = {}) {
  const { main } = content;
  main.questions = main.questions.map((question) => (question.id === id ? { ...question, ...changes, version: 2 } : question));
  main.keys[id] = { ...main.keys[id] as object, version: 2 };
  main.feedback[id] = { ...main.feedback[id] as object, version: 2 };
}
