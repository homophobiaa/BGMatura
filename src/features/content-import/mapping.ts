import type { LearningContent } from "@/features/learning/content";
import type { PackageDocument, PackageQuestion, PackageWork, QuestionPackage } from "./package-schema";
import type { ImportSettings } from "./settings";

export type ImportSubject = "BULGARIAN_LANGUAGE" | "LITERATURE";

export interface MappedProvenance {
  origin: "ORIGINAL" | "ADAPTED" | "OFFICIAL";
  attribution: string;
  sourceReference: string;
  editorName: string;
  reviewStatus: "UNREVIEWED" | "NEEDS_REVISION";
  reviewNotes: string | null;
}

/** One question as the site stores it. References still use the ids of the package. */
export interface MappedQuestion {
  externalId: string;
  version: string;
  active: boolean;
  rightsCleared: boolean;
  subject: ImportSubject;
  type: "MULTIPLE_CHOICE" | "SHORT_RESPONSE" | "EXTENDED_RESPONSE" | "ARGUMENTATIVE_WRITING";
  prompt: string;
  assessmentMode: "OBJECTIVE" | "SELF_REVIEW";
  maximumPoints: number | null;
  explanation: string | null;
  referenceGuidance: string | null;
  rubric: { id: string; description: string; indicativePoints?: number }[] | null;
  acceptedAnswers: string[];
  caseSensitive: boolean;
  options: string[];
  correctOptionIndex: number | null;
  /** Topic ids of the package, or the section's name for a language question. */
  topics: string[];
  works: string[];
  passages: string[];
  image: string | null;
  provenance: MappedProvenance;
}

export interface MappedPassage {
  /** The package gives documents no id, so a document is identified by the first question that uses it. */
  externalId: string;
  version: string;
  title: string;
  subject: ImportSubject;
  content: LearningContent;
  image: string | null;
  provenance: MappedProvenance;
}

export interface MappedWork {
  externalId: string;
  version: string;
  title: string;
  authorName: string;
  authorContext: string;
  topic: string;
  genre: string;
  creationContext: string;
  composition: string;
  titleMeaning: string;
  importantIdeas: string[];
  sourceReference: string;
}

export interface MappedPackage {
  questions: MappedQuestion[];
  passages: MappedPassage[];
  works: MappedWork[];
  /** Every topic the questions and works need, in the order of the programme. */
  topics: { ref: string; title: string; subject: ImportSubject }[];
}

/** Turns the package into the site's own records. Pure, so the same input always gives the same result. */
export function mapPackage(source: QuestionPackage, settings: ImportSettings): MappedPackage {
  const passages = new Map<string, MappedPassage>();
  const questions = source.questions.map((question) => {
    const subject: ImportSubject = question.section === settings.literatureSection ? "LITERATURE" : "BULGARIAN_LANGUAGE";
    const { provenance, rightsCleared } = mapProvenance(question, settings);
    const passageIds = question.docs.map((document, index) => {
      const key = JSON.stringify([subject, document]);
      const passage = passages.get(key) ?? mapPassage(document, `${question.id}#${index + 1}`, question, subject, provenance);
      passages.set(key, passage);
      return passage.externalId;
    });
    return { ...mapAnswer(question, settings), externalId: question.id, version: String(question.version), active: question.active, rightsCleared,
      subject, prompt: question.prompt, topics: subject === "LITERATURE" ? question.topics : [question.section], works: question.works,
      passages: [...new Set(passageIds)], image: question.image ?? null, provenance };
  });

  const sections = [...new Set(source.questions.map(({ section }) => section))].filter((section) => section !== settings.literatureSection);
  return {
    questions, passages: [...passages.values()], works: source.works.map(mapWork),
    topics: [
      ...source.topics.map(({ id, name }) => ({ ref: id, title: name, subject: "LITERATURE" as const })),
      ...sections.map((section) => ({ ref: section, title: section, subject: "BULGARIAN_LANGUAGE" as const })),
    ],
  };
}

function mapAnswer(question: PackageQuestion, settings: ImportSettings) {
  const { value, accepted } = question.key;
  const answerText = typeof value === "object" ? value.example : `${value}`;
  const objective = { assessmentMode: "OBJECTIVE" as const, maximumPoints: question.points, explanation: question.feedback, referenceGuidance: null, rubric: null };
  if (question.type === "choice") {
    return { ...objective, type: "MULTIPLE_CHOICE" as const, options: question.options, correctOptionIndex: Number(value), acceptedAnswers: [], caseSensitive: false };
  }
  if (question.type === "exact") {
    return { ...objective, type: "SHORT_RESPONSE" as const, options: [], correctOptionIndex: null, acceptedAnswers: [answerText, ...accepted], caseSensitive: question.caseSensitive };
  }
  const rubric = typeof value === "object" ? value.rubric.map((item, index) => typeof item === "string"
    ? { id: `criterion-${index + 1}`, description: item }
    : { id: `criterion-${index + 1}`, description: item.label, indicativePoints: item.points }) : null;
  return {
    type: settings.argumentativeWriting.includes(question.id) ? "ARGUMENTATIVE_WRITING" as const : "EXTENDED_RESPONSE" as const,
    assessmentMode: "SELF_REVIEW" as const, maximumPoints: null, explanation: null,
    referenceGuidance: [answerText, question.key.rubricNote, question.feedback].filter(Boolean).join("\n\n"), rubric,
    acceptedAnswers: [], caseSensitive: false, options: [], correctOptionIndex: null,
  };
}

function mapProvenance(question: PackageQuestion, settings: ImportSettings): { provenance: MappedProvenance; rightsCleared: boolean } {
  const rule = settings.sources.find(({ startsWith }) => question.source.startsWith(startsWith)) ?? { origin: "ADAPTED" as const, rightsCleared: false };
  const notes = [
    question.status === "rewrite" ? "Пакетът иска въпросът да се преработи преди употреба." : null,
    question.status === "review" ? "Пакетът оставя въпроса за преглед преди употреба." : null,
    // The site gives written answers no score, so the points are kept only for the editor.
    question.type === "manual" ? `Точки в пакета: ${question.points}.` : null,
  ].filter((note) => note !== null);
  return { rightsCleared: rule.rightsCleared, provenance: {
    origin: rule.origin, attribution: rule.origin === "ORIGINAL" ? settings.authorName : question.source,
    sourceReference: [question.source, ...question.sourceUrls].join("\n"), editorName: settings.authorName,
    reviewStatus: question.status === "rewrite" ? "NEEDS_REVISION" : "UNREVIEWED", reviewNotes: notes.length > 0 ? notes.join("\n") : null,
  } };
}

function mapPassage(document: PackageDocument, externalId: string, question: PackageQuestion, subject: ImportSubject, provenance: MappedProvenance): MappedPassage {
  const paragraph = (text: string) => ({ type: "paragraph" as const, content: [{ type: "text" as const, text }] });
  const paragraphs = (text: string | undefined) => (text ?? "").split(/\n+/).map((line) => line.trim()).filter(Boolean).map(paragraph);
  return {
    externalId, version: String(question.version), title: document.title, subject, image: document.image ?? null,
    content: { version: 1, blocks: [
      ...paragraphs(document.text),
      ...(document.table ? [{ type: "table" as const, caption: document.title, headers: document.table.headers, rows: document.table.rows.map((row) => row.map(String)) }] : []),
      ...paragraphs(document.note),
    ] },
    provenance: { ...provenance, attribution: document.source ?? provenance.attribution, reviewNotes: null },
  };
}

function mapWork(work: PackageWork): MappedWork {
  return {
    // The catalog has no versions of its own.
    externalId: work.id, version: "1", title: work.title, authorName: work.author, authorContext: work.authorInfo, topic: work.topic, genre: work.genre,
    creationContext: `${work.period}\n\n${work.publication}`, composition: work.composition, titleMeaning: work.titleMeaning,
    importantIdeas: work.focus.split(";").map((idea) => idea.trim()).filter(Boolean), sourceReference: work.sources.join(", ") || "—",
  };
}
