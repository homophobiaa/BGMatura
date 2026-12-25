import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { getDatabase } from "@/server/database";
import { EditorialError } from "@/server/editorial";

/** What a reader may see of an image. The picture itself and the private note are never selected by accident. */
export const publicImageColumns = { id: true, width: true, height: true, alt: true, credit: true, licence: true } satisfies Prisma.ContentImageSelect;

export async function requireImage(transaction: Prisma.TransactionClient, imageId: string | null) {
  if (imageId !== null && await transaction.contentImage.count({ where: { id: imageId } }) === 0) {
    throw new EditorialError("invalid", "The image no longer exists.", { imageId: ["The image no longer exists."] });
  }
}

export function readImageData(id: string, database: PrismaClient = getDatabase()) {
  return database.contentImage.findUnique({ where: { id }, select: { data: true } });
}
