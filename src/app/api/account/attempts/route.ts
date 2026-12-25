import { historyModeSchema } from "@/features/attempts/history-item";
import { listStudentHistory } from "@/features/attempts/server/history";
import { getSignedInUser } from "@/features/admin/server/authorization";
import { AdminConfigurationError } from "@/features/admin/server/environment";
import { privateHeaders } from "@/server/http";

/** The signed-in student's own finished attempts, one page at a time. Nobody else's, whatever the query says. */
export async function GET(request: Request) {
  try {
    const user = await getSignedInUser(request.headers);
    if (user === null) return Response.json({ error: "unauthorized" }, { status: 401, headers: privateHeaders });
    const { searchParams } = new URL(request.url);
    const mode = historyModeSchema.safeParse(searchParams.get("mode"));
    return Response.json(await listStudentHistory(user.id, { cursor: searchParams.get("cursor") ?? undefined, mode: mode.data }), { headers: privateHeaders });
  } catch (error) {
    const status = error instanceof AdminConfigurationError ? 503 : 500;
    return Response.json({ error: "unavailable" }, { status, headers: privateHeaders });
  }
}
