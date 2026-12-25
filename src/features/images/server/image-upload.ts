import "server-only";
import sharp from "sharp";
import { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { requireAdmin } from "@/features/admin/server/authorization";
import { EditorialError, editorialMutation, parseEditorialInput } from "@/server/editorial";
import { imageUploadLimits } from "../image";
import { publicImageColumns } from "./content-images";

const longestSide = 1600;
/** A small file can unpack into a huge picture; refuse it before it uses the server's memory. */
const maximumPixels = 40_000_000;
const acceptedFormats = new Set(["png", "jpeg", "webp"]);

const line = z.string().trim().min(1).max(500);
const uploadSchema = z.strictObject({
  file: z.instanceof(File), alt: line, credit: line, licence: line, sourceNote: z.string().trim().max(2000).transform((note) => note || null),
});

function refuseFile(message: string): never {
  throw new EditorialError("invalid", "Check the highlighted fields.", { file: [message] });
}

/**
 * Decodes the upload and writes a new WebP. The real format is read from the bytes, never from the name
 * or the declared type, and the result keeps no metadata: a camera or an archive may have stored a name there.
 */
export async function encodeImage(file: Buffer): Promise<{ data: Uint8Array<ArrayBuffer>; width: number; height: number }> {
  try {
    const source = sharp(file, { limitInputPixels: maximumPixels });
    const { format } = await source.metadata();
    if (!acceptedFormats.has(format)) refuseFile("Use a PNG, JPEG or WebP image.");
    const { data, info } = await source.rotate()
      .resize({ width: longestSide, height: longestSide, fit: "inside", withoutEnlargement: true })
      // Diagrams arrive as PNG: keep their thin lines and small text exact.
      .webp(format === "png" ? { lossless: true } : { quality: 85 })
      .toBuffer({ resolveWithObject: true });
    return { data: new Uint8Array(data), width: info.width, height: info.height };
  } catch (error) {
    if (error instanceof EditorialError) throw error;
    return refuseFile("Use a PNG, JPEG or WebP image.");
  }
}

/** Stores an image and its description together. There is no editing: a changed picture or text is a new upload. */
export async function uploadImage(form: FormData, requestHeaders: Headers, database?: PrismaClient) {
  // Decoding costs time and memory, so only an editor's file gets that far.
  await requireAdmin(requestHeaders);
  const { file, ...description } = parseEditorialInput(uploadSchema, Object.fromEntries(form));
  if (file.size > imageUploadLimits.fileBytes) refuseFile("The image is larger than 4 MB.");
  const encoded = await encodeImage(Buffer.from(await file.arrayBuffer()));
  if (encoded.data.byteLength > 2 * 1024 * 1024) refuseFile("The image is too detailed. Upload a smaller one.");
  return editorialMutation(requestHeaders, (transaction) =>
    transaction.contentImage.create({ data: { ...encoded, ...description }, select: publicImageColumns }), database);
}
