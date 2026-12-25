import { getDatabase } from "@/server/database";
import { privateHeaders } from "@/server/http";

// Ask the database every time, never answer from a page built earlier.
export const dynamic = "force-dynamic";

/**
 * For an uptime monitor and `npm run deploy:check`: 200 when the site can reach its database, 503 when it cannot.
 * It is public, so it says nothing about the cause; that goes to the server log.
 */
export async function GET() {
  try {
    await getDatabase().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers: privateHeaders });
  } catch (error) {
    // Only the kind of error: a connection error's message can contain the host and the role.
    console.error("Health check: the database is not reachable.", error instanceof Error ? error.name : "Unknown error");
    return Response.json({ status: "unavailable" }, { status: 503, headers: privateHeaders });
  }
}
