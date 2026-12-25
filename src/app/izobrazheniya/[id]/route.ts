import { z } from "zod";
import { readImageData } from "@/features/images/server/content-images";

/**
 * Serves one stored image. The address is a random id that says nothing about the picture, and the row
 * never changes, so browsers and the host may keep it for good.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const image = z.uuid().safeParse(id).success ? await readImageData(id) : null;
  if (!image) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(image.data, { headers: {
    "Content-Type": "image/webp",
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Disposition": "inline",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "X-Robots-Tag": "noindex",
  } });
}
