import { z } from "zod";

/** Only explicit web links and same-site paths; never interpret editorial HTML. */
export function isSafeContentLink(value: string): boolean {
  if (/[\s\\\u0000-\u001f\u007f]/u.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}

const text = z.string().max(10000).refine((value) => value.trim().length > 0, "Text must not be blank.");
const inlineSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("text"), text }),
  z.strictObject({ type: z.literal("link"), text, href: z.string().max(2048).refine(isSafeContentLink, "Use an http(s) URL or a same-site path.") }),
]);
const inlines = z.array(inlineSchema).min(1).max(100);

/** One line of plain text. A cell may be empty, for example the corner of a table. */
const cell = z.string().max(2000).refine((value) => !/[\r\n]/.test(value), "A table cell is a single line.");
const tableBlockSchema = z.strictObject({
  type: z.literal("table"), caption: text,
  headers: z.array(cell).min(1).max(12), rows: z.array(z.array(cell)).min(1).max(100),
}).refine(({ headers, rows }) => rows.every((row) => row.length === headers.length), { path: ["rows"], message: "Every row needs one cell for each column." });

/** One line that must say something. */
const line = cell.refine((value) => value.trim().length > 0, "Text must not be blank.");

/** A rule at a glance: in which case, what is written, and an example. */
const ruleBlockSchema = z.strictObject({
  type: z.literal("rule"), title: line,
  cases: z.array(z.strictObject({ when: line, write: line, example: cell })).min(1).max(8),
});

/** Wrong beside right, with an optional reason. */
const comparisonBlockSchema = z.strictObject({
  type: z.literal("comparison"), title: line,
  pairs: z.array(z.strictObject({ wrong: line, right: line, why: cell })).min(1).max(20),
});

/**
 * A small exercise inside a lesson, to try the rule at once. It is part of the explanation, so its answer is public.
 * Never put a question of the bank here: those are graded on the server.
 */
const choiceBlockSchema = z.strictObject({
  type: z.literal("choice"), question: text,
  options: z.array(line).min(2).max(4), correct: z.int().min(0), explanation: text,
}).refine(({ options, correct }) => correct < options.length, { path: ["correct"], message: "Choose one of the options as the right one." });

/** Versioned, deliberately small structured editor format. Empty blocks are valid drafts. */
export const learningContentSchema = z.strictObject({
  version: z.literal(1),
  blocks: z.array(z.discriminatedUnion("type", [
    z.strictObject({ type: z.literal("paragraph"), content: inlines }),
    z.strictObject({ type: z.literal("heading"), level: z.union([z.literal(2), z.literal(3)]), text }),
    z.strictObject({ type: z.literal("list"), ordered: z.boolean(), items: z.array(inlines).min(1).max(100) }),
    z.strictObject({ type: z.literal("example"), title: text, content: inlines }),
    z.strictObject({ type: z.literal("quotation"), content: inlines, attribution: text }),
    tableBlockSchema,
    ruleBlockSchema,
    comparisonBlockSchema,
    choiceBlockSchema,
  ])).max(500),
});

export type LearningContent = z.infer<typeof learningContentSchema>;
type LearningBlock = LearningContent["blocks"][number];

/** Blocks that teach. A reading text of the exam is quoted as it is, so it has none of them. */
export const teachingBlockTypes = ["rule", "comparison", "choice"] as const satisfies readonly LearningBlock["type"][];

export const readingTextSchema = learningContentSchema.refine(
  ({ blocks }) => !blocks.some(({ type }) => teachingBlockTypes.some((teaching) => teaching === type)),
  { path: ["blocks"], message: "A reading text cannot hold rules, comparisons or exercises." },
);
