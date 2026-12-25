import "server-only";
import { z } from "zod";
import { EditorialError } from "./editorial";

const optionalText = z.string().trim().min(1).max(20000).nullable().default(null);

/** Where a question or passage comes from and whether an editor has reviewed it. Only `attribution` is public. */
export const provenanceSchema = z.strictObject({
  origin: z.enum(["ORIGINAL", "ADAPTED", "OFFICIAL"]), editorName: optionalText,
  attribution: optionalText, sourceReference: optionalText, reviewNotes: optionalText,
  reviewStatus: z.enum(["UNREVIEWED", "NEEDS_REVISION", "REVIEWED"]).default("UNREVIEWED"),
});

/** Checks the review decision and records who confirmed it and when. */
export function reviewedProvenance(provenance: z.infer<typeof provenanceSchema>, reviewerId: string) {
  const reviewed = provenance.reviewStatus === "REVIEWED";
  if (reviewed && (!provenance.editorName || (provenance.origin !== "ORIGINAL" && !provenance.attribution))) {
    throw new EditorialError("invalid", "Record the editor and source attribution before confirming review.", { provenance: ["Review requires an editor and appropriate attribution."] });
  }
  if (provenance.reviewStatus === "NEEDS_REVISION" && !provenance.reviewNotes) {
    throw new EditorialError("invalid", "Say what needs to change.", { reviewNotes: ["Describe what has to be revised."] });
  }
  return { ...provenance, reviewedBy: reviewed ? reviewerId : null, reviewedAt: reviewed ? new Date() : null };
}
