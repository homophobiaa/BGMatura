import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { publicImageColumns } from "@/features/images/server/content-images";
import { passageSchema, type Passage } from "../passage";

/** A question's passages in reading order, with only the columns a student may see. */
export const publicPassageLinks = {
  orderBy: { position: "asc" },
  select: { passage: { select: { id: true, title: true, content: true, attribution: true, image: { select: publicImageColumns }, status: true } } },
} satisfies Prisma.Question$passagesArgs;

type PassageLink = Prisma.QuestionPassageGetPayload<typeof publicPassageLinks>;

/** Built field by field and parsed, so a column added later cannot reach a student by accident. */
export function toPublicPassages(links: readonly PassageLink[]): Passage[] {
  return links.map(({ passage: { id, title, content, attribution, image } }) => passageSchema.parse({ id, title, content, attribution, image }));
}
