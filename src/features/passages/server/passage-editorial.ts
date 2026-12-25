import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { learningContentSchema } from "@/features/learning/content";
import { requireImage } from "@/features/images/server/content-images";
import { checkDraftVersion, draftIdentity, EditorialError, editorialId, editorialMutation, editorialTitle, parseEditorialInput } from "@/server/editorial";
import { provenanceSchema, reviewedProvenance } from "@/server/editorial-provenance";

export const passageDraftSchema = z.strictObject({
  ...draftIdentity, title: editorialTitle, subject: z.enum(["BULGARIAN_LANGUAGE", "LITERATURE"]),
  content: learningContentSchema, imageId: editorialId.nullable().default(null), provenance: provenanceSchema,
});

const saved = { id: true, status: true, updatedAt: true } as const;

export function savePassageDraft(input: unknown, requestHeaders: Headers, database?: PrismaClient) {
  return editorialMutation(requestHeaders, async (transaction, admin) => {
    const { id, expectedUpdatedAt, provenance, ...fields } = parseEditorialInput(passageDraftSchema, input);
    await requireImage(transaction, fields.imageId);
    const data = { ...fields, ...reviewedProvenance(provenance, admin.id) };
    if (!id) return transaction.passage.create({ data: { id: randomUUID(), ...data }, select: saved });
    const previous = await transaction.passage.findUniqueOrThrow({ where: { id }, include: { _count: { select: { questions: true } } } });
    checkDraftVersion(previous, expectedUpdatedAt);
    if (previous.subject !== fields.subject && previous._count.questions > 0) {
      throw new EditorialError("linked", "Unlink the passage from its questions before changing its subject.", { subject: ["Questions of the current subject use this passage."] });
    }
    return transaction.passage.update({ where: { id }, data, select: saved });
  }, database);
}

const publicationSchema = z.strictObject({ id: editorialId, publish: z.boolean() });

type PublishablePassage = { content: unknown; editorName: string | null; origin: string; attribution: string | null; reviewStatus: string };

/** What is still missing: text, an editor, the credit the origin requires, or a confirmed review. */
export function passagePublicationProblems(passage: PublishablePassage): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  const content = learningContentSchema.safeParse(passage.content);
  if (!content.success) fields.content = ["Fix the structured content and unsafe links."];
  else if (content.data.blocks.length === 0) fields.content = ["Add the text of the passage."];
  const provenance: string[] = [];
  if (!passage.editorName) provenance.push("Record the editor of the passage.");
  if (passage.origin !== "ORIGINAL" && !passage.attribution) provenance.push("Add the attribution that credits the source of adapted or official material.");
  if (passage.reviewStatus !== "REVIEWED") provenance.push("Review the passage and record the review before publishing.");
  if (provenance.length) fields.provenance = provenance;
  return fields;
}

/**
 * Publishes a passage that is complete and reviewed. Unpublishing
 * keeps questions linked, but takes them out of new practice sessions and exams until it is published again.
 */
export function setPassagePublication(input: unknown, requestHeaders: Headers, database?: PrismaClient) {
  return editorialMutation(requestHeaders, async (transaction) => {
    const { id, publish } = parseEditorialInput(publicationSchema, input);
    const passage = await transaction.passage.findUniqueOrThrow({ where: { id } });
    if (publish) {
      const fields = passagePublicationProblems(passage);
      if (Object.keys(fields).length) throw new EditorialError("invalid", "Complete and review this passage before publication.", fields);
    }
    return transaction.passage.update({ where: { id }, data: { status: publish ? "PUBLISHED" : "DRAFT" }, select: saved });
  }, database);
}
