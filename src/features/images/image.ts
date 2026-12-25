import { z } from "zod";

/** A picture with everything a reader may know about it. The size is fixed, so the page never jumps while it loads. */
export const contentImageSchema = z.strictObject({
  id: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string(),
  credit: z.string(),
  licence: z.string(),
});

export type ContentImage = z.infer<typeof contentImageSchema>;

/**
 * A question's picture as the server sends it to a student. The credit often names the person in a
 * portrait, so it arrives only together with the answer.
 */
export const questionImageSchema = contentImageSchema.omit({ credit: true, licence: true }).extend({
  credit: z.string().optional(),
  licence: z.string().optional(),
});

export type QuestionImage = z.infer<typeof questionImageSchema>;

export function toQuestionImage({ id, width, height, alt, credit, licence }: ContentImage, showCredit: boolean): QuestionImage {
  return { id, width, height, alt, ...(showCredit ? { credit, licence } : {}) };
}

export function imagePath(id: string): string {
  return `/izobrazheniya/${id}`;
}

export const imageUploadLimits = {
  /** Below the 4.5 MB request limit of the production host. */
  fileBytes: 4 * 1024 * 1024,
  accept: "image/png,image/jpeg,image/webp",
} as const;
