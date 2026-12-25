import { z } from "zod";

const text = z.string().trim().min(1);

/**
 * What the package itself does not say, decided by the project. The file stays beside the package in the
 * git-ignored `.local/imports/`, because it names people and describes private agreements.
 */
export const importSettingsSchema = z.strictObject({
  /** The `ContentSource` record. */
  title: text,
  receivedOn: z.iso.date(),
  rightsNote: text.optional(),
  locationNote: text.optional(),
  /** Credited publicly for original tasks, and recorded as the editor of every imported record. */
  authorName: text,
  literatureSection: text,
  /** Section of the package -> slug of an existing topic. A section that is not listed uses, or becomes, a topic with its own name. */
  sectionTopics: z.record(z.string(), text).default({}),
  /**
   * How each `source` text is classified; the first rule whose start matches wins. Without a rule a question is
   * treated as adapted from someone else's work with unclear rights, so it is never presented as original or published.
   */
  sources: z.array(z.strictObject({ startsWith: text, origin: z.enum(["ORIGINAL", "ADAPTED", "OFFICIAL"]), rightsCleared: z.boolean() })).default([]),
  /** Pictures we may use, by their path in the package. A picture that is not listed is not imported. */
  images: z.record(z.string(), z.strictObject({ alt: text.max(500), credit: text.max(500), licence: text.max(500), sourceNote: text.max(2000).optional() })).default({}),
  /** Written tasks that are a whole argumentative text rather than a longer answer. */
  argumentativeWriting: z.array(text).default([]),
  /** Reported duplicates that an editor has looked at and wants to keep. */
  acceptedDuplicates: z.array(text).default([]),
  /** Who approved the main part of the package, and when. Required to publish it in bulk. */
  approval: z.strictObject({ by: text, on: z.iso.date() }).optional(),
});

export type ImportSettings = z.infer<typeof importSettingsSchema>;
