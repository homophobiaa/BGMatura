import { z } from "zod";
import { contentImageSchema, type ContentImage } from "@/features/images/image";
import { translateEditorialMessage } from "../editorial-messages";
import { editorialEndpoint, type EditorialKind } from "../learning-kind-labels";

/** Client side of the editorial API: one place that sends commands and reads the typed response. */
export type EditorialFailure = { ok: false; error: string; message: string; fields: Record<string, string[]> };
export type EditorialResult<T> = { ok: true; record: T } | EditorialFailure;

export type LearningCommand =
  | { operation: "save"; draft: Record<string, unknown> }
  | { operation: "publish" | "unpublish"; id: string }
  | { operation: "delete"; id: string; confirmation: string };

const failureSchema = z.object({
  error: z.string(),
  message: z.string(),
  fields: z.record(z.string(), z.array(z.string())).optional(),
});

export const savedRecordSchema = z.object({
  id: z.uuid(),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  updatedAt: z.string(),
});
export type SavedRecord = z.infer<typeof savedRecordSchema>;

const networkFailure: EditorialFailure = { ok: false, error: "network", message: "Няма връзка със сървъра. Провери интернета и опитай отново.", fields: {} };

export function sendEditorialCommand<T>(kind: EditorialKind, command: LearningCommand, recordSchema: z.ZodType<T>): Promise<EditorialResult<T>> {
  return sendEditorialRequest(editorialEndpoint(kind), { headers: { "Content-Type": "application/json" }, body: JSON.stringify(command) }, recordSchema);
}

/** Uploads one image with its description. The browser sets the form's own content type. */
export function uploadContentImage(form: FormData): Promise<EditorialResult<ContentImage>> {
  return sendEditorialRequest("/api/admin/images", { body: form }, contentImageSchema);
}

async function sendEditorialRequest<T>(endpoint: string, request: RequestInit, recordSchema: z.ZodType<T>): Promise<EditorialResult<T>> {
  let response: Response;
  try {
    response = await fetch(endpoint, { method: "POST", ...request });
  } catch {
    return networkFailure;
  }
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) {
    const parsed = z.object({ record: recordSchema }).safeParse(body);
    if (parsed.success) return { ok: true, record: parsed.data.record };
    return { ok: false, error: "unavailable", message: "Отговорът на сървъра е неочакван. Презареди страницата.", fields: {} };
  }
  const failure = failureSchema.safeParse(body);
  if (!failure.success) return { ok: false, error: "unavailable", message: "Операцията не бе изпълнена. Опитай отново.", fields: {} };
  return { ok: false, error: failure.data.error, message: translateEditorialMessage(failure.data.message), fields: failure.data.fields ?? {} };
}
