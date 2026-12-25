import "server-only";

export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "Vary": "Cookie",
  "X-Robots-Tag": "noindex, nofollow",
};

export class InvalidJsonError extends Error {}

/** Streams a body into a bounded buffer instead of trusting Content-Length. Returns null when it is too long. */
export async function readBoundedBytes(body: ReadableStream<Uint8Array>, maximumLength: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > maximumLength) {
        await reader.cancel();
        return null;
      }
      chunks.push(chunk.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function readBoundedJson(request: Request): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    throw new InvalidJsonError("Send an application/json body.");
  }
  if (!request.body) throw new InvalidJsonError("A JSON body is required.");
  const bytes = await readBoundedBytes(request.body, 65536);
  if (!bytes) throw new InvalidJsonError("The request exceeds the 64 KiB limit.");
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw new InvalidJsonError("Send valid UTF-8 JSON.");
  }
}
