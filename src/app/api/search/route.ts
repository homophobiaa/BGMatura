import type { NextRequest } from "next/server";

import { parseSearchQuery } from "@/features/search/matching";
import { searchPublishedContent } from "@/features/search/server/search";

/** The search while a visitor types. The same published records as /tarsene; a query that is too short finds nothing. */
export async function GET(request: NextRequest) {
  const query = parseSearchQuery(request.nextUrl.searchParams.get("q") ?? undefined);
  try {
    return Response.json({ hits: query ? await searchPublishedContent(query) : [] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Search failed.", error instanceof Error ? error.name : "unknown");
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
