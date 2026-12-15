import { z } from "zod";

/**
 * Browser calls to the attempt API, shared by the exam pages. The attempt's HttpOnly cookie is scoped to
 * `/api/attempts/{id}`, so it travels with these requests automatically and is never visible to scripts.
 * Failures come back as Bulgarian messages the page can show as they are.
 */
export type ApiResult<T> = { ok: true; value: T } | { ok: false; code: string; message: string; status: number };

const failureSchema = z.object({ error: z.string(), message: z.string() });

export const offlineMessage = "Няма връзка със сървъра. Провери интернета и опитай отново.";
const unexpectedMessage = "Отговорът на сървъра е неочакван. Презареди страницата.";

export async function callAttemptApi<T>(path: string, init: RequestInit, schema: z.ZodType<T>): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      cache: "no-store",
      ...(init.body ? { headers: { "Content-Type": "application/json" } } : {}),
    });
  } catch {
    return { ok: false, code: "network", message: offlineMessage, status: 0 };
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const failure = failureSchema.safeParse(body);
    return failure.success
      ? { ok: false, code: failure.data.error, message: failure.data.message, status: response.status }
      : { ok: false, code: "unexpected", message: unexpectedMessage, status: response.status };
  }
  const parsed = schema.safeParse(body);
  return parsed.success
    ? { ok: true, value: parsed.data }
    : { ok: false, code: "unexpected", message: unexpectedMessage, status: response.status };
}

export function startExamAttempt(examId: string) {
  return callAttemptApi("/api/attempts", { method: "POST", body: JSON.stringify({ mode: "exam", examId }) }, z.object({ id: z.uuid() }));
}
