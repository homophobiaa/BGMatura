import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { starterAuthors } from "./authors.ts";
import { previousStarterExamDescription, starterExamConfiguration, starterExams, starterExamSlots } from "./exams.ts";
import { starterLessons } from "./lessons.ts";
import { starterQuestions } from "./questions.ts";
import { starterTopics } from "./topics.ts";
import { starterQuestionId, type StarterQuestion } from "./types.ts";
import { starterWorks } from "./works.ts";

/**
 * Seeds the starter study content: authors, works, topics, lessons, questions, and two mock
 * exams. The content is AI-drafted and must be rechecked by an editor before launch.
 *
 * Like the demo seed, it is idempotent: a record that already exists (by slug, or by fixed id
 * for questions and exams) is left exactly as it is, so rerunning never duplicates anything and
 * never overwrites an editor's changes. The one exception is a mock exam that still has our earlier
 * description word for word: it gets the current one (#291).
 */
export interface StarterSeedOptions {
  /**
   * Publishes everything (the default for the development phase). Without it, every record is
   * a draft and every question is unreviewed, ready for editors to check in the admin area.
   */
  readonly publish: boolean;
}

export interface StarterSeedResult {
  readonly created: number;
  readonly skipped: number;
}

export const starterEditorName = "Чернова (AI)";
const starterReviewer = "Начално съдържание (AI), да се провери преди старт";
const starterReviewNote = "AI-чернова, създадена от началния seed. Редактор трябва да провери съдържанието преди публичното пускане на сайта.";

export async function seedStarterContent(database: PrismaClient, options: StarterSeedOptions): Promise<StarterSeedResult> {
  const status = options.publish ? "PUBLISHED" : "DRAFT";
  let created = 0;
  let skipped = 0;
  const count = (wasCreated: boolean) => (wasCreated ? created++ : skipped++);

  for (const author of starterAuthors) {
    const existing = await database.author.findUnique({ where: { slug: author.slug }, select: { id: true } });
    if (!existing) await database.author.create({ data: { ...author, status } });
    count(!existing);
  }

  for (const { authorSlug, ...work } of starterWorks) {
    const existing = await database.work.findUnique({ where: { slug: work.slug }, select: { id: true } });
    if (!existing) {
      const author = await database.author.findUniqueOrThrow({ where: { slug: authorSlug }, select: { id: true } });
      await database.work.create({ data: {
        ...work,
        themes: [...work.themes], characters: [...work.characters], importantIdeas: [...work.importantIdeas],
        authorId: author.id, status,
      } });
    }
    count(!existing);
  }

  // Parents come before their children in the data, so a parent always exists when needed.
  for (const { parentSlug, ...topic } of starterTopics) {
    const existing = await findTopicId(database, topic.subject, topic.slug);
    if (!existing) {
      const parentId = parentSlug ? await findTopicId(database, topic.subject, parentSlug) : null;
      if (parentSlug && !parentId) throw new Error(`Topic ${topic.slug} needs its parent ${parentSlug} first.`);
      await database.topic.create({ data: { ...topic, parentId, status } });
    }
    count(!existing);
  }

  for (const { topicSlug, ...lesson } of starterLessons) {
    const existing = await database.lesson.findUnique({ where: { slug: lesson.slug }, select: { id: true } });
    if (!existing) {
      const topicId = await requireTopicId(database, "BULGARIAN_LANGUAGE", topicSlug);
      await database.lesson.create({ data: { ...lesson, topicId, status } });
    }
    count(!existing);
  }

  for (const question of starterQuestions) {
    const id = starterQuestionId(question.number);
    const exists = (await database.question.count({ where: { id } })) > 0;
    if (!exists) await createQuestion(database, question, options);
    count(!exists);
  }

  const configurationExists = (await database.examConfiguration.count({ where: { id: starterExamConfiguration.id } })) > 0;
  if (!configurationExists) await database.examConfiguration.create({ data: starterExamConfiguration });
  count(!configurationExists);

  const slots = starterExamSlots();
  for (const exam of starterExams) {
    const exists = (await database.exam.count({ where: { id: exam.id } })) > 0;
    if (!exists) {
      await database.exam.create({ data: {
        id: exam.id, title: exam.title, description: exam.description,
        configurationId: starterExamConfiguration.id, classification: "ORIGINAL", status,
        // Points come from the blueprint slot at each position, so they always match it.
        questions: { create: exam.questionNumbers.map((number, position) => ({
          questionId: starterQuestionId(number), position, points: slotPoints(slots, position, exam.title),
        })) },
      } });
    } else {
      await database.exam.updateMany({
        where: { id: exam.id, description: previousStarterExamDescription },
        data: { description: exam.description },
      });
    }
    count(!exists);
  }

  return { created, skipped };
}

function slotPoints(slots: ReturnType<typeof starterExamSlots>, position: number, examTitle: string): number {
  const slot = slots[position];
  if (!slot) throw new Error(`${examTitle} has more questions than its blueprint.`);
  return slot.points;
}

async function findTopicId(database: PrismaClient, subject: StarterQuestion["subject"], slug: string): Promise<string | null> {
  const topic = await database.topic.findUnique({ where: { subject_slug: { subject, slug } }, select: { id: true } });
  return topic?.id ?? null;
}

async function requireTopicId(database: PrismaClient, subject: StarterQuestion["subject"], slug: string): Promise<string> {
  const id = await findTopicId(database, subject, slug);
  if (!id) throw new Error(`Topic ${slug} (${subject}) does not exist.`);
  return id;
}

/**
 * Creates the question as a draft with its options, links, and provenance, then publishes it
 * when asked — the same order an editor follows, so the database checks apply at each step.
 */
async function createQuestion(database: PrismaClient, question: StarterQuestion, options: StarterSeedOptions) {
  const id = starterQuestionId(question.number);
  const topicIds = await Promise.all(question.topicSlugs.map((slug) => requireTopicId(database, question.subject, slug)));
  const workIds = await Promise.all((question.workSlugs ?? []).map(async (slug) =>
    (await database.work.findUniqueOrThrow({ where: { slug }, select: { id: true } })).id));

  await database.$transaction(async (transaction) => {
    const base = { id, subject: question.subject, prompt: question.prompt, status: "DRAFT" as const, provenance: { create: starterProvenance(options) } };
    if (question.kind === "multiple-choice") {
      const createdQuestion = await transaction.question.create({
        data: {
          ...base, type: "MULTIPLE_CHOICE", assessmentMode: "OBJECTIVE", maximumPoints: 1, explanation: question.explanation,
          options: { create: question.options.map((text, position) => ({ text, position })) },
        },
        include: { options: true },
      });
      const correct = createdQuestion.options.find((option) => option.position === question.correctIndex);
      if (!correct) throw new Error(`Starter question ${question.number} has no option at index ${question.correctIndex}.`);
      await transaction.question.update({ where: { id }, data: { correctOptionId: correct.id } });
    } else if (question.kind === "short-response") {
      await transaction.question.create({ data: {
        ...base, type: "SHORT_RESPONSE", assessmentMode: "OBJECTIVE", maximumPoints: question.maximumPoints,
        explanation: question.explanation, acceptedAnswers: [...question.acceptedAnswers],
      } });
    } else {
      await transaction.question.create({ data: {
        ...base, type: question.type, assessmentMode: "SELF_REVIEW", referenceGuidance: question.referenceGuidance,
        rubric: question.rubric.map((criterion) => ({ ...criterion })),
      } });
    }
    await transaction.questionTopic.createMany({ data: topicIds.map((topicId) => ({ questionId: id, topicId, subject: question.subject })) });
    if (workIds.length > 0) await transaction.questionWork.createMany({ data: workIds.map((workId) => ({ questionId: id, workId })) });
    if (options.publish) await transaction.question.update({ where: { id }, data: { status: "PUBLISHED" } });
  });
}

/**
 * Publishing requires a recorded review. The project owner decided that during development the
 * starter content may be published straight away; the review entry then names the seed itself,
 * never a real editor, and its note says the content must be rechecked before launch.
 */
function starterProvenance(options: StarterSeedOptions) {
  return {
    origin: "ORIGINAL" as const,
    editorName: starterEditorName,
    reviewStatus: options.publish ? ("REVIEWED" as const) : ("UNREVIEWED" as const),
    reviewedBy: options.publish ? starterReviewer : null,
    reviewedAt: options.publish ? new Date() : null,
    reviewNotes: starterReviewNote,
  };
}
