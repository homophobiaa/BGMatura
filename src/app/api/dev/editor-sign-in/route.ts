import { NextResponse, type NextRequest } from "next/server";
import { createLocalEditorSession, isLoopbackRequest, localEditorEmail } from "@/features/admin/server/local-sign-in";
import { getDatabase } from "@/server/database";

/** Development-only: see `src/features/admin/server/local-sign-in.ts`. Anywhere else this route does not exist. */
export async function POST(request: NextRequest) {
  const email = localEditorEmail();
  const url = new URL(request.url);
  const host = request.headers.get("host");
  const hostUrl = host && URL.canParse(`http://${host}`) ? new URL(`http://${host}`) : null;
  if (!email || !isLoopbackRequest(url) || !hostUrl || !isLoopbackRequest(hostUrl)) return new NextResponse(null, { status: 404 });
  if (request.headers.get("origin") !== url.origin) return new NextResponse(null, { status: 403 });

  const login = await createLocalEditorSession(getDatabase(), email);
  const response = NextResponse.redirect(new URL("/admin", url), 303);
  for (const cookie of login.cookies) {
    response.cookies.set(cookie.name, cookie.value, {
      path: cookie.path, httpOnly: cookie.httpOnly ?? true, secure: false, sameSite: "lax",
      // The helper's own `expires` is not a timestamp; the session row holds the real expiry.
      expires: login.session.expiresAt,
    });
  }
  return response;
}
