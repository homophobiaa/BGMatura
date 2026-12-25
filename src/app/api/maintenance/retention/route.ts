import { removeExpiredData } from "@/features/maintenance/retention";
import { isScheduledRequest } from "@/features/maintenance/server/cron-access";
import { getDatabase } from "@/server/database";
import { privateHeaders } from "@/server/http";

/** The daily clean-up, called by the schedule in vercel.json. The scheduler can only send GET requests. */
export async function GET(request: Request) {
  if (!isScheduledRequest(request.headers)) return Response.json({ error: "unauthorized" }, { status: 401, headers: privateHeaders });
  try {
    const removed = await removeExpiredData(getDatabase());
    console.info("Data clean-up finished.", removed);
    return Response.json(removed, { headers: privateHeaders });
  } catch (error) {
    console.error("Data clean-up failed.", error instanceof Error ? error.name : "Unknown error");
    return Response.json({ error: "failed" }, { status: 500, headers: privateHeaders });
  }
}
