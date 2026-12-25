import "server-only";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { passagePublicationProblems } from "@/features/passages/server/passage-editorial";
import { toQuestionDefinition } from "@/features/questions/server/question-definitions";
import { checkPublicationReadiness } from "@/features/questions/server/question-publication";
import { mapPackage, type MappedQuestion } from "../mapping";
import { PackageError, type QuestionPackage } from "../package-schema";
import { fingerprint } from "../record-state";
import { addNote } from "../report";
import type { ImportSettings } from "../settings";
import { findPackageDuplicates } from "./import-package";
import { importedQuestionInclude, passageState, questionState } from "./stored-records";

export interface PublishInput { sourceKey: string; package: QuestionPackage; settings: ImportSettings }

export interface PublishReport {
  readonly published: string[];
  readonly publishedPassages: string[];
  readonly alreadyPublished: string[];
  /** Reason -> ids of the questions that were skipped. A question can have several reasons. */
  readonly notes: Map<string, string[]>;
}

const publishInclude = {
  ...importedQuestionInclude,
  image: { select: { alt: true } },
  topics: { select: { topicId: true } },
  works: { select: { workId: true, work: { select: { status: true, author: { select: { status: true } } } } } },
  passages: { select: { passageId: true, passage: true }, orderBy: { position: "asc" } },
} satisfies Prisma.QuestionInclude;

type Candidate = Prisma.QuestionGetPayload<{ include: typeof publishInclude }>;

/**
 * Publishes the questions of the package's main part, which its author approved, with the passages they use.
 * The approval covers exactly what was imported: a question that an editor changed later is left to the editor.
 * Everything else that the editor's own publish button requires is required here too, and whatever cannot be
 * published is skipped with its reason.
 */
export async function publishApproved(input: PublishInput, database: PrismaClient, { dryRun }: { dryRun: boolean }): Promise<PublishReport> {
  const { sourceKey, settings } = input;
  const { approval } = settings;
  if (!approval) throw new PackageError(["settings: record who approved the package and when (approval) before publishing."]);
  const questions = mapPackage(input.package, settings).questions.filter(({ active }) => active);

  return database.$transaction(async (transaction) => {
    const report: PublishReport = { published: [], publishedPassages: [], alreadyPublished: [], notes: new Map() };
    const stored = new Map((await transaction.question.findMany({ where: { sourceKey }, include: publishInclude })).map((question) => [question.externalId, question]));
    const openTopics = await findOpenTopics(transaction);
    const duplicates = await findPackageDuplicates(transaction, sourceKey, questions);
    const questionIds: string[] = [];
    const passages = new Map<string, string>();

    for (const question of questions) {
      const candidate = stored.get(question.externalId);
      if (candidate?.status === "PUBLISHED") { report.alreadyPublished.push(question.externalId); continue; }
      const reasons = candidate
        ? findReasons(question, candidate, openTopics)
        : ["Not imported yet"];
      if (duplicates.has(question.externalId) && !settings.acceptedDuplicates.includes(question.externalId)) {
        reasons.push("Repeats another question. Settle it, or list it in acceptedDuplicates");
      }
      if (!candidate || reasons.length > 0) {
        for (const reason of reasons) addNote(report, reason, question.externalId);
        continue;
      }
      report.published.push(question.externalId);
      questionIds.push(candidate.id);
      for (const { passage } of candidate.passages) if (passage.status !== "PUBLISHED") passages.set(passage.id, passage.externalId ?? passage.id);
    }
    report.publishedPassages.push(...passages.values());
    if (dryRun) return report;

    const review = { reviewStatus: "REVIEWED" as const, reviewedBy: approval.by, reviewedAt: new Date(approval.on) };
    await transaction.passage.updateMany({ where: { id: { in: [...passages.keys()] } }, data: { ...review, status: "PUBLISHED" } });
    await transaction.questionProvenance.updateMany({ where: { questionId: { in: questionIds } }, data: review });
    await transaction.question.updateMany({ where: { id: { in: questionIds } }, data: { status: "PUBLISHED" } });
    return report;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 10_000, timeout: 180_000 });
}

function findReasons(question: MappedQuestion, candidate: Candidate, openTopics: ReadonlySet<string>): string[] {
  const reasons: string[] = [];
  if (candidate.sourceVersion !== question.version) reasons.push("The package has another version. Import it first");
  if (fingerprint(questionState(candidate)) !== candidate.importedHash) reasons.push("An editor changed it after the import, so the approval does not cover it. Publish it in the admin area");
  if (!question.rightsCleared) reasons.push("The rights to its source are not cleared in the import settings");
  if (question.image !== null && candidate.imageId === null) reasons.push("Its picture is missing");
  if (candidate.topics.some(({ topicId }) => !openTopics.has(topicId))) reasons.push("Its topic is not published");
  if (candidate.works.some(({ work }) => work.status !== "PUBLISHED" || work.author.status !== "PUBLISHED")) reasons.push("A linked work or its author is not published");
  if (candidate.passages.some(({ passage }) => !isApprovedPassage(passage))) reasons.push("Its reading text has no text yet or was changed after the import");

  const provenance = candidate.provenance && { ...candidate.provenance, reviewStatus: "REVIEWED" as const };
  const problems = checkPublicationReadiness({ ...candidate, topicLinkCount: candidate.topics.length, imageAlt: candidate.image?.alt ?? null, provenance });
  reasons.push(...problems.map(({ message }) => message));
  if (problems.length === 0) toQuestionDefinition(candidate);
  return reasons;
}

/** Published already, or complete and exactly as imported. */
function isApprovedPassage(passage: Candidate["passages"][number]["passage"]): boolean {
  if (passage.status === "PUBLISHED") return true;
  return fingerprint(passageState(passage)) === passage.importedHash
    && Object.keys(passagePublicationProblems({ ...passage, reviewStatus: "REVIEWED" })).length === 0;
}

/** Topics that students can reach: published, like every topic above them. */
async function findOpenTopics(transaction: Prisma.TransactionClient): Promise<Set<string>> {
  const topics = new Map((await transaction.topic.findMany({ select: { id: true, parentId: true, status: true } })).map((topic) => [topic.id, topic]));
  const isOpen = (id: string, seen: readonly string[] = []): boolean => {
    const topic = topics.get(id);
    if (topic?.status !== "PUBLISHED" || seen.includes(id)) return false;
    return topic.parentId === null || isOpen(topic.parentId, [...seen, id]);
  };
  return new Set([...topics.keys()].filter((id) => isOpen(id)));
}
