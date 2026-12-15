import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminAuthorizationError, getSignedInUser, requireAdmin } from "./authorization";
import { AdminConfigurationError } from "./environment";

/**
 * For admin pages and layouts: returns the request headers and the signed-in admin,
 * or sends the visitor to the sign-in page. Every admin page calls this itself,
 * because a layout check alone does not protect a page.
 */
export async function requireAdminPage() {
  const requestHeaders = new Headers(await headers());
  try {
    const admin = await requireAdmin(requestHeaders);
    return { admin, requestHeaders };
  } catch (error) {
    if (error instanceof AdminAuthorizationError || error instanceof AdminConfigurationError) redirect("/admin/sign-in");
    throw error;
  }
}

/**
 * Like `requireAdminPage`, but a visitor who is signed in without editor rights (a student) is not sent
 * round to the sign-in page: the caller shows them why administration is closed. Used only by the
 * admin start page (`src/app/admin/page.tsx`); every other admin page still redirects.
 */
export async function readAdminPageAccess() {
  const requestHeaders = new Headers(await headers());
  try {
    const admin = await requireAdmin(requestHeaders);
    return { access: "granted" as const, admin, requestHeaders };
  } catch (error) {
    if (error instanceof AdminConfigurationError) redirect("/admin/sign-in");
    if (!(error instanceof AdminAuthorizationError)) throw error;
    const user = await getSignedInUser(requestHeaders);
    if (user === null) redirect("/admin/sign-in");
    return { access: "denied" as const, user };
  }
}
