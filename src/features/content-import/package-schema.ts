import { z } from "zod";

/**
 * The files of a supplied question package. Unknown fields are refused rather than dropped, so a new
 * package version cannot lose information without anyone noticing.
 */
const text = z.string().trim().min(1);
const version = z.number().int().positive();

const documentSchema = z.strictObject({
  title: text,
  text: text.optional(),
  image: text.optional(),
  table: z.strictObject({ headers: z.array(z.string()).min(1), rows: z.array(z.array(z.union([z.string(), z.number()]))).min(1) }).optional(),
  note: text.optional(),
  source: text.optional(),
}).refine((document) => document.text ?? document.image ?? document.table, "A document needs text, an image or a table.");

const questionSchema = z.strictObject({
  id: text,
  version,
  section: text,
  category: text.optional(),
  type: z.enum(["choice", "exact", "manual"]),
  prompt: text,
  options: z.array(text).default([]),
  points: z.number().positive(),
  caseSensitive: z.boolean().default(false),
  /** Accepted but not used: the site always shows options in the stored order. */
  shuffle: z.boolean().optional(),
  source: text,
  sourceUrls: z.array(text).default([]),
  topics: z.array(text).default([]),
  works: z.array(text).default([]),
  image: text.optional(),
  docs: z.array(documentSchema).default([]),
  status: z.enum(["review", "rewrite"]).optional(),
});

const rubricItemSchema = z.union([text, z.strictObject({ label: text, points: z.number().nonnegative() })]);
const keySchema = z.strictObject({
  version,
  value: z.union([z.number().int(), text, z.strictObject({ example: text, rubric: z.array(rubricItemSchema).min(1) })]),
  accepted: z.array(text).default([]),
  rubricNote: text.optional(),
});
const feedbackSchema = z.strictObject({ version, explanation: text });

const catalogSchema = z.strictObject({
  topics: z.array(z.strictObject({ id: text, name: text, grade: z.number().int() })),
  works: z.array(z.strictObject({
    id: text, topic: text, title: text, author: text, genre: text, period: text, publication: text,
    composition: text, titleMeaning: text, focus: text, authorInfo: text, sources: z.array(text),
  })),
  /** Texts of the language rules; they become lessons in a separate step (#282). */
  rules: z.record(z.string(), text),
  /** Past exam papers as lists of question ids; they become exams in a separate step (#281). */
  modules: z.record(z.string(), z.array(text)),
});

export type PackageDocument = z.infer<typeof documentSchema>;
export type PackageKey = z.infer<typeof keySchema>;
export type PackageWork = z.infer<typeof catalogSchema>["works"][number];

export interface PackageQuestion extends z.infer<typeof questionSchema> {
  readonly key: PackageKey;
  readonly feedback: string;
  /** From the main part of the package, which its author approved, not from the part still to be reviewed. */
  readonly active: boolean;
}

export interface QuestionPackage {
  readonly questions: readonly PackageQuestion[];
  readonly topics: z.infer<typeof catalogSchema>["topics"];
  readonly works: readonly PackageWork[];
  readonly modules: z.infer<typeof catalogSchema>["modules"];
}

export interface RawPackagePart { questions: unknown; keys: unknown; feedback: unknown }
export interface RawPackage { catalog: unknown; main: RawPackagePart; additional: RawPackagePart | null }

/** Every reason a package was refused. The messages name records and fields, never their text. */
export class PackageError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`The package has ${problems.length} problem(s).`);
  }
}

/** Checks the whole package before anything is written, and joins each question with its key and explanation. */
export function parsePackage(raw: RawPackage): QuestionPackage {
  const problems: string[] = [];
  const read = <T>(schema: z.ZodType<T>, input: unknown, name: string): T | null => {
    const parsed = schema.safeParse(input);
    if (parsed.success) return parsed.data;
    for (const issue of parsed.error.issues) problems.push(`${name}${issue.path.length ? ` (${issue.path.join(".")})` : ""}: ${issue.message}`);
    return null;
  };

  const catalog = read(catalogSchema, raw.catalog, "catalog");
  const questions: PackageQuestion[] = [];

  const readPart = (part: RawPackagePart, name: string, active: boolean) => {
    const entries = read(z.array(z.looseObject({ id: text })), part.questions, `${name} questions`) ?? [];
    const keys = read(z.record(z.string(), z.unknown()), part.keys, `${name} keys`) ?? {};
    const feedback = read(z.record(z.string(), z.unknown()), part.feedback, `${name} feedback`) ?? {};
    const ids = new Set(entries.map(({ id }) => id));
    for (const id of Object.keys(keys)) if (!ids.has(id)) problems.push(`${id}: a key without a question.`);
    for (const id of Object.keys(feedback)) if (!ids.has(id)) problems.push(`${id}: an explanation without a question.`);

    for (const entry of entries) {
      const question = read(questionSchema, entry, entry.id);
      const key = entry.id in keys ? read(keySchema, keys[entry.id], `${entry.id} key`) : null;
      const explanation = entry.id in feedback ? read(feedbackSchema, feedback[entry.id], `${entry.id} explanation`) : null;
      if (!(entry.id in keys)) problems.push(`${entry.id}: no key.`);
      if (!(entry.id in feedback)) problems.push(`${entry.id}: no explanation.`);
      if (!question || !key || !explanation) continue;
      if (key.version !== question.version) problems.push(`${entry.id}: the key is for another version.`);
      if (explanation.version !== question.version) problems.push(`${entry.id}: the explanation is for another version.`);
      const problem = findKeyProblem(question, key);
      if (problem) problems.push(`${entry.id}: ${problem}`);
      questions.push({ ...question, key, feedback: explanation.explanation, active });
    }
  };
  readPart(raw.main, "main", true);
  if (raw.additional) readPart(raw.additional, "additional", false);

  problems.push(...repeated(questions.map(({ id }) => id)).map((id) => `${id}: the id is used more than once.`));
  if (catalog) problems.push(...findReferenceProblems(catalog, questions));
  if (!catalog || problems.length > 0) throw new PackageError(problems);
  return { questions, topics: catalog.topics, works: catalog.works, modules: catalog.modules };
}

function findKeyProblem(question: z.infer<typeof questionSchema>, key: PackageKey): string | null {
  if (question.type === "choice") {
    if (question.options.length < 2) return "a choice question needs at least two options.";
    if (typeof key.value !== "number" || key.value < 0 || key.value >= question.options.length) return "the key does not point to one of the options.";
    return null;
  }
  if (question.options.length > 0) return "only a choice question has options.";
  if (typeof key.value === "number") return "the key of a written answer must be text.";
  if (question.type === "exact" && typeof key.value !== "string") return "a short answer needs its accepted text as the key.";
  return null;
}

function findReferenceProblems(catalog: z.infer<typeof catalogSchema>, questions: readonly PackageQuestion[]): string[] {
  const topicIds = new Set(catalog.topics.map(({ id }) => id));
  const workIds = new Set(catalog.works.map(({ id }) => id));
  const questionIds = new Set(questions.map(({ id }) => id));
  return [
    ...repeated(catalog.topics.map(({ id }) => id)).map((id) => `topic ${id}: the id is used more than once.`),
    ...repeated(catalog.works.map(({ id }) => id)).map((id) => `work ${id}: the id is used more than once.`),
    ...catalog.works.filter((work) => !topicIds.has(work.topic)).map((work) => `work ${work.id}: its topic does not exist.`),
    ...questions.flatMap((question) => [
      ...question.topics.filter((id) => !topicIds.has(id)).map((id) => `${question.id}: topic ${id} does not exist.`),
      ...question.works.filter((id) => !workIds.has(id)).map((id) => `${question.id}: work ${id} does not exist.`),
      ...repeated(question.topics).map((id) => `${question.id}: topic ${id} is listed twice.`),
      ...repeated(question.works).map((id) => `${question.id}: work ${id} is listed twice.`),
    ]),
    ...Object.entries(catalog.modules).flatMap(([name, ids]) =>
      ids.filter((id) => !questionIds.has(id)).map((id) => `module ${name}: question ${id} does not exist.`)),
  ];
}

function repeated(values: readonly string[]): string[] {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}
