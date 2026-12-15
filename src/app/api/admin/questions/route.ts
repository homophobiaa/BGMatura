import { z } from "zod";
import { requireAdmin } from "@/features/admin/server/authorization";
import { editorialResponse, readEditorialJson } from "@/features/admin/server/http";
import { listQuestions } from "@/features/admin/server/question-editing";
import { readQuestionListFilters } from "@/features/admin/question-list-filters";
import { saveQuestionDraft } from "@/features/questions/server/question-drafts";
import { setQuestionPublication } from "@/features/questions/server/question-status";
import { editorialId, parseEditorialInput } from "@/server/editorial";

const schema = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("save"), draft: z.unknown() }),
  z.strictObject({ operation: z.enum(["publish", "unpublish"]), id: editorialId }),
]);

export async function POST(request: Request) {
  return editorialResponse(async () => {
    await requireAdmin(request.headers);
    const command = parseEditorialInput(schema, await readEditorialJson(request));
    if (command.operation === "save") return saveQuestionDraft(command.draft, request.headers);
    return setQuestionPublication({ id: command.id, publish: command.operation === "publish" }, request.headers);
  });
}

/**
 * Searches the bank for the exam question picker with the admin list's filters
 * (`q`, `type`, `topic`, `status`, `page`). It returns summaries only, never answer keys.
 */
export async function GET(request: Request) {
  const filters = readQuestionListFilters(Object.fromEntries(new URL(request.url).searchParams));
  return editorialResponse(() => listQuestions(filters, request.headers));
}
