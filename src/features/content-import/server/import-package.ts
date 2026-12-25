import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { slugFromTitle } from "@/features/admin/slug";
import { encodeImage } from "@/features/images/server/image-upload";
import { passageDraftSchema } from "@/features/passages/server/passage-editorial";
import { questionDraftSchema } from "@/features/questions/server/question-drafts";
import { findDuplicates } from "../duplicates";
import { mapPackage, type MappedPackage, type MappedPassage, type MappedQuestion, type MappedWork } from "../mapping";
import { normalizeText } from "../normalize-text";
import { PackageError, type QuestionPackage } from "../package-schema";
import { decideImport, fingerprint, type StoredState } from "../record-state";
import { addNote, createReport, type ImportReport, type RecordKind } from "../report";
import type { ImportSettings } from "../settings";
import { importedQuestionInclude, passageState, questionState, workState, type QuestionState } from "./stored-records";

export interface ImportInput {
  sourceKey: string;
  package: QuestionPackage;
  settings: ImportSettings;
  /** Reads a picture of the package, or returns null when the file is missing. */
  readImage: (path: string) => Promise<Buffer | null>;
}

/** Ends the transaction of a dry run after all its work, so the report describes exactly what an import would do. */
class DryRunFinished extends Error {}

type Transaction = Prisma.TransactionClient;
type ImageRow = Prisma.ContentImageCreateManyInput;

/**
 * Imports a checked package in one transaction: either all of it is stored or nothing. New records are drafts.
 * A dry run does the same work and rolls it back.
 */
export async function importPackage(input: ImportInput, database: PrismaClient, { dryRun }: { dryRun: boolean }): Promise<ImportReport> {
  const mapped = mapPackage(input.package, input.settings);
  // Decoding pictures is slow, so it happens before the transaction opens.
  const images = await readImages(input);
  let report = createReport();
  try {
    await database.$transaction(async (transaction) => {
      report = createReport();
      await writePackage(transaction, input, mapped, images, report);
      if (dryRun) throw new DryRunFinished();
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 10_000, timeout: 180_000 });
  } catch (error) {
    if (!(error instanceof DryRunFinished)) throw error;
  }
  return report;
}

async function writePackage(transaction: Transaction, input: ImportInput, mapped: MappedPackage, images: Map<string, ImageRow>, report: ImportReport) {
  const { sourceKey, settings } = input;
  await saveSource(transaction, sourceKey, settings);
  const topicIds = await resolveTopics(transaction, mapped, settings, report);
  const workIds = await importWorks(transaction, sourceKey, mapped.works, topicIds, report);
  await saveImages(transaction, images, report);
  const imageId = (path: string | null) => (path === null ? null : images.get(path)?.id ?? null);
  const passageIds = await importPassages(transaction, sourceKey, mapped.passages, imageId, report);
  await importQuestions(transaction, sourceKey, mapped.questions, { topicIds, workIds, passageIds, imageId }, report);
  await reportDuplicates(transaction, sourceKey, mapped, report);

  for (const { externalId, image } of [...mapped.passages, ...mapped.questions]) {
    if (image !== null && !images.has(image)) addNote(report, "The picture is not in the import settings or its file is missing, so it was not imported", externalId);
  }
}

async function saveSource(transaction: Transaction, key: string, settings: ImportSettings) {
  const data = { title: settings.title, receivedOn: new Date(settings.receivedOn), rightsNote: settings.rightsNote ?? null, locationNote: settings.locationNote ?? null };
  await transaction.contentSource.upsert({ where: { key }, create: { key, ...data }, update: data });
}

/** Topics have no identity in the package's terms, so they are found by the configured slug, their own slug or their title. */
async function resolveTopics(transaction: Transaction, mapped: MappedPackage, settings: ImportSettings, report: ImportReport): Promise<Map<string, string>> {
  const existing = await transaction.topic.findMany({ select: { id: true, slug: true, title: true, subject: true, status: true } });
  const ids = new Map<string, string>();
  for (const [index, topic] of mapped.topics.entries()) {
    const configuredSlug = topic.subject === "BULGARIAN_LANGUAGE" ? settings.sectionTopics[topic.ref] : undefined;
    const slug = configuredSlug ?? slugFromTitle(topic.title);
    const candidates = existing.filter(({ subject }) => subject === topic.subject);
    const found = candidates.find((candidate) => candidate.slug === slug)
      ?? (configuredSlug ? undefined : candidates.find(({ title }) => normalizeText(title) === normalizeText(topic.title)));
    if (!found && configuredSlug) throw new PackageError([`settings: there is no language topic with the slug ${configuredSlug}.`]);
    const id = found?.id ?? randomUUID();
    if (!found) await transaction.topic.create({ data: { id, slug, title: topic.title, subject: topic.subject, position: index } });
    report.records.push({ kind: "topic", decision: found ? "unchanged" : "new", id: slug });
    ids.set(topic.ref, id);
  }
  return ids;
}

async function importWorks(transaction: Transaction, sourceKey: string, works: MappedWork[], topicIds: Map<string, string>, report: ImportReport): Promise<Map<string, string>> {
  const authors = await transaction.author.findMany({ select: { id: true, name: true, slug: true, context: true } });
  const existing = await transaction.work.findMany();
  const slugs = new Set(existing.map(({ slug }) => slug));
  const ids = new Map<string, string>();

  for (const work of works) {
    let author = authors.find(({ name }) => normalizeText(name) === normalizeText(work.authorName));
    if (!author) {
      author = await transaction.author.create({ data: { name: work.authorName, slug: slugFromTitle(work.authorName), context: work.authorContext }, select: { id: true, name: true, slug: true, context: true } });
      authors.push(author);
      report.records.push({ kind: "author", decision: "new", id: author.slug });
    } else if (!author.context?.trim()) {
      await transaction.author.update({ where: { id: author.id }, data: { context: work.authorContext } });
      author.context = work.authorContext;
      report.records.push({ kind: "author", decision: "changed", id: author.slug });
    }

    const { externalId, version } = work;
    const notes = workState({ ...work, authorId: author.id, topicId: requireReference(topicIds, work.topic) });
    const authorId = author.id;
    const stored = existing.find((candidate) => candidate.sourceKey === sourceKey && candidate.externalId === externalId);
    const sameWork = stored ? undefined : existing.find((candidate) => candidate.sourceKey === null && candidate.authorId === authorId && normalizeText(candidate.title) === normalizeText(work.title));

    if (sameWork) {
      ids.set(externalId, sameWork.id);
      if (sameWork.status === "PUBLISHED") {
        report.records.push({ kind: "work", decision: "kept", id: externalId });
        addNote(report, "The work was on the site before and is published, so its notes were not filled in. Unpublish it and import again to fill the empty ones", externalId);
        continue;
      }
      // The editor's own text always wins; without a hash, later imports leave the record alone.
      const filled = {
        topicId: sameWork.topicId ?? notes.topicId, genre: sameWork.genre ?? notes.genre, creationContext: sameWork.creationContext ?? notes.creationContext,
        composition: sameWork.composition ?? notes.composition, titleMeaning: sameWork.titleMeaning ?? notes.titleMeaning,
        importantIdeas: sameWork.importantIdeas.length > 0 ? sameWork.importantIdeas : notes.importantIdeas, sourceReference: sameWork.sourceReference ?? notes.sourceReference,
      };
      await transaction.work.update({ where: { id: sameWork.id }, data: { ...filled, sourceKey, externalId, sourceVersion: version } });
      report.records.push({ kind: "work", decision: "changed", id: externalId });
      addNote(report, "The work was on the site before as a draft. Only its empty notes were filled in", externalId);
      continue;
    }

    const id = stored?.id ?? randomUUID();
    ids.set(externalId, id);
    const decision = decideImport({ state: notes, version }, stored && storedState(stored, workState(stored)));
    report.records.push({ kind: "work", decision, id: externalId });
    const imported = { ...notes, sourceKey, externalId, sourceVersion: version, importedHash: fingerprint(notes) };
    if (decision === "new") {
      const plainSlug = slugFromTitle(work.title);
      const slug = slugs.has(plainSlug) ? `${plainSlug}-${author.slug}` : plainSlug;
      slugs.add(slug);
      await transaction.work.create({ data: { id, slug, ...imported } });
    } else if (decision === "changed") {
      await transaction.work.update({ where: { id }, data: imported });
    }
  }
  return ids;
}

async function readImages({ sourceKey, settings, readImage }: ImportInput): Promise<Map<string, ImageRow>> {
  const rows = new Map<string, ImageRow>();
  for (const [path, description] of Object.entries(settings.images)) {
    const file = await readImage(path);
    if (!file) continue;
    const { alt, credit, licence, sourceNote = null } = description;
    // The same file and text always get the same id, so importing again reuses the stored picture.
    const id = identifierFrom([sourceKey, path, createHash("sha256").update(file).digest("hex"), alt, credit, licence, sourceNote]);
    rows.set(path, { id, ...(await encodeImage(file)), alt, credit, licence, sourceNote });
  }
  return rows;
}

function identifierFrom(parts: readonly (string | null)[]): string {
  const hash = createHash("sha256").update(JSON.stringify(parts)).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

async function saveImages(transaction: Transaction, images: Map<string, ImageRow>, report: ImportReport) {
  const rows = [...images.values()];
  const stored = new Set((await transaction.contentImage.findMany({ where: { id: { in: rows.map(({ id }) => id ?? "") } }, select: { id: true } })).map(({ id }) => id));
  await transaction.contentImage.createMany({ data: rows.filter(({ id }) => !stored.has(id ?? "")) });
  for (const [path, { id }] of images) report.records.push({ kind: "image", decision: stored.has(id ?? "") ? "unchanged" : "new", id: path });
}

async function importPassages(transaction: Transaction, sourceKey: string, passages: MappedPassage[], imageId: (path: string | null) => string | null, report: ImportReport) {
  const existing = new Map((await transaction.passage.findMany({ where: { sourceKey } })).map((passage) => [passage.externalId, passage]));
  const ids = new Map<string, string>();
  for (const { externalId, version, provenance, title, subject, content, image } of passages) {
    const stored = existing.get(externalId);
    const id = stored?.id ?? randomUUID();
    ids.set(externalId, id);
    const { success } = passageDraftSchema.safeParse({ title, subject, content, imageId: imageId(image), provenance });
    if (!success) throw new PackageError([`${externalId}: the text does not fit the rules for reading passages.`]);
    const data = { title, subject, content, imageId: imageId(image), ...provenance };
    const state = passageState(data);
    const decision = decideImport({ state, version }, stored && storedState(stored, passageState(stored)));
    report.records.push({ kind: "passage", decision, id: externalId });
    const imported = { ...data, sourceKey, externalId, sourceVersion: version, importedHash: fingerprint(state) };
    if (decision === "new") await transaction.passage.create({ data: { id, ...imported } });
    if (decision === "changed") await transaction.passage.update({ where: { id }, data: imported });
  }
  reportMissing(existing, ids, "passage", report);
  return ids;
}

interface References {
  topicIds: Map<string, string>; workIds: Map<string, string>; passageIds: Map<string, string>; imageId: (path: string | null) => string | null;
}

async function importQuestions(transaction: Transaction, sourceKey: string, questions: MappedQuestion[], references: References, report: ImportReport) {
  const existing = new Map((await transaction.question.findMany({ where: { sourceKey }, include: importedQuestionInclude })).map((question) => [question.externalId, question]));
  const ids = new Map<string, string>();
  const created: PreparedQuestion[] = [];
  const changed: PreparedQuestion[] = [];

  for (const question of questions) {
    const { externalId, version } = question;
    const stored = existing.get(externalId);
    const id = stored?.id ?? randomUUID();
    ids.set(externalId, id);
    const state = toQuestionState(question, references);
    requireEditable(externalId, state);
    const decision = decideImport({ state, version }, stored && storedState(stored, questionState(stored)));
    report.records.push({ kind: "question", decision, id: externalId });
    if (decision === "changed" && stored?.sourceVersion === version) addNote(report, "Updated although the version number is the same: the package or the import settings changed", externalId);
    const prepared = { id, state, identity: { sourceKey, externalId, sourceVersion: version, importedHash: fingerprint(state) } };
    if (decision === "new") created.push(prepared);
    if (decision === "changed") changed.push(prepared);
  }

  await transaction.question.createMany({ data: created.map(({ id, state, identity }) => ({ id, ...questionColumns(state), ...identity })) });
  for (const { id, state, identity } of changed) {
    // Clear the reference to the question's own option before its options are replaced.
    await transaction.question.update({ where: { id }, data: { correctOptionId: null } });
    const where = { questionId: id };
    await transaction.questionOption.deleteMany({ where });
    await transaction.questionTopic.deleteMany({ where });
    await transaction.questionWork.deleteMany({ where });
    await transaction.questionPassage.deleteMany({ where });
    await transaction.questionProvenance.deleteMany({ where });
    await transaction.question.update({ where: { id }, data: { ...questionColumns(state), ...identity } });
  }
  await saveQuestionParts(transaction, [...created, ...changed]);
  reportMissing(existing, ids, "question", report);
}

interface PreparedQuestion {
  id: string; state: QuestionState & Pick<MappedQuestion, "subject" | "type" | "assessmentMode" | "rubric" | "provenance">;
  identity: { sourceKey: string; externalId: string; sourceVersion: string; importedHash: string };
}

function toQuestionState(question: MappedQuestion, { topicIds, workIds, passageIds, imageId }: References): PreparedQuestion["state"] {
  const { subject, type, prompt, assessmentMode, maximumPoints, explanation, referenceGuidance, rubric, acceptedAnswers, caseSensitive, options, correctOptionIndex, provenance } = question;
  return {
    subject, type, prompt, assessmentMode, maximumPoints, explanation, referenceGuidance, rubric, acceptedAnswers, caseSensitive, options, correctOptionIndex, provenance,
    topicIds: question.topics.map((ref) => requireReference(topicIds, ref)).sort(), workIds: question.works.map((ref) => requireReference(workIds, ref)).sort(),
    passageIds: question.passages.map((ref) => requireReference(passageIds, ref)), imageId: imageId(question.image),
  };
}

/** The question form must be able to open and save what the import writes, so both follow the same rules. */
function requireEditable(externalId: string, state: PreparedQuestion["state"]) {
  const { assessmentMode, options, correctOptionIndex, acceptedAnswers, caseSensitive, maximumPoints, explanation, referenceGuidance, rubric, ...common } = state;
  const answer = assessmentMode === "OBJECTIVE"
    ? { maximumPoints, explanation, ...(state.type === "MULTIPLE_CHOICE" ? { options: options.map((text) => ({ text })), correctOptionIndex } : { acceptedAnswers, caseSensitive }) }
    : { referenceGuidance, rubric };
  const parsed = questionDraftSchema.safeParse({ ...common, assessmentMode, ...answer });
  if (!parsed.success) {
    throw new PackageError(parsed.error.issues.map((issue) => `${externalId} (${issue.path.join(".")}): does not fit the rules for questions.`));
  }
}

function questionColumns(state: PreparedQuestion["state"]) {
  const { subject, type, prompt, assessmentMode, maximumPoints, explanation, referenceGuidance, acceptedAnswers, caseSensitive, imageId } = state;
  return { subject, type, prompt, assessmentMode, maximumPoints, explanation, referenceGuidance, acceptedAnswers, caseSensitive, imageId, rubric: state.rubric ?? Prisma.DbNull };
}

async function saveQuestionParts(transaction: Transaction, questions: PreparedQuestion[]) {
  const options = questions.flatMap(({ id, state }) => state.options.map((text, position) =>
    ({ id: randomUUID(), questionId: id, questionType: "MULTIPLE_CHOICE" as const, text, position, correct: position === state.correctOptionIndex })));
  await transaction.questionOption.createMany({ data: options.map(({ id, questionId, questionType, text, position }) => ({ id, questionId, questionType, text, position })) });
  const correctOptionIds = options.filter(({ correct }) => correct).map(({ id }) => id);
  // One statement for all keys: hundreds of single updates would be slow against a remote database.
  if (correctOptionIds.length > 0) {
    await transaction.$executeRaw`UPDATE "Question" AS question SET "correctOptionId" = option.id FROM "QuestionOption" AS option
      WHERE option."questionId" = question.id AND option.id = ANY(${correctOptionIds}::uuid[])`;
  }
  await transaction.questionTopic.createMany({ data: questions.flatMap(({ id, state }) => state.topicIds.map((topicId) => ({ questionId: id, topicId, subject: state.subject }))) });
  await transaction.questionWork.createMany({ data: questions.flatMap(({ id, state }) => state.workIds.map((workId) => ({ questionId: id, workId, subject: "LITERATURE" as const }))) });
  await transaction.questionPassage.createMany({ data: questions.flatMap(({ id, state }) => state.passageIds.map((passageId, position) => ({ questionId: id, passageId, position, subject: state.subject }))) });
  await transaction.questionProvenance.createMany({ data: questions.map(({ id, state }) => ({ questionId: id, ...state.provenance })) });
}

async function reportDuplicates(transaction: Transaction, sourceKey: string, mapped: MappedPackage, report: ImportReport) {
  for (const [id, twins] of await findPackageDuplicates(transaction, sourceKey, mapped.questions)) {
    addNote(report, "The same words and options as another question", `${id} = ${twins.join(" = ")}`);
  }
}

/** Compares the package with itself and with every question that did not come from it. */
export async function findPackageDuplicates(transaction: Transaction, sourceKey: string, questions: readonly MappedQuestion[]): Promise<Map<string, string[]>> {
  const bank = await transaction.question.findMany({
    where: { OR: [{ sourceKey: null }, { sourceKey: { not: sourceKey } }] }, select: { id: true, prompt: true, options: { select: { text: true } } },
  });
  return findDuplicates(
    questions.map(({ externalId, prompt, options, passages, image }) => ({ label: externalId, prompt, options, materials: [...passages, image ?? ""] })),
    bank.map(({ id, prompt, options }) => ({ label: id, prompt, options: options.map(({ text }) => text), materials: [] })),
  );
}

function storedState(record: { importedHash: string | null; sourceVersion: string | null; status: string }, state: unknown): StoredState {
  return { state, importedHash: record.importedHash, sourceVersion: record.sourceVersion ?? "", published: record.status === "PUBLISHED" };
}

function requireReference(ids: ReadonlyMap<string, string>, ref: string): string {
  const id = ids.get(ref);
  // The package check already refused unknown references.
  if (!id) throw new Error(`The import lost track of ${ref}.`);
  return id;
}

function reportMissing(existing: ReadonlyMap<string | null, unknown>, ids: ReadonlyMap<string, string>, kind: RecordKind, report: ImportReport) {
  for (const externalId of existing.keys()) {
    if (externalId !== null && !ids.has(externalId)) addNote(report, `No longer in the package. The ${kind} was left as it is`, externalId);
  }
}
