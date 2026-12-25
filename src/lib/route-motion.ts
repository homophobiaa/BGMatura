/**
 * Which motion a route gets from the shared site chrome (the sticky header and page transitions).
 * Tiers: .claude/DESIGN.md section 10.1; how the chrome uses them: documentation/MOTION.md.
 */

/**
 * Screens where a student answers questions or an editor works (the focus tier). The site header is
 * not sticky there, because exam and practice screens pin their own bar (timer, progress) and admin
 * editors pin their own panels, and nothing else may compete with them.
 */
export function isFocusRoute(pathname: string): boolean {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
  // An exam attempt: /matura/opit/<attemptId>.
  if (pathname.startsWith("/matura/opit/")) return true;
  // A practice session: /testove/uprazhnenie/<attemptId>. The catalog /testove itself is a content page.
  const practiceSegments = pathname.split("/").filter(Boolean);
  return practiceSegments[0] === "testove" && practiceSegments.length >= 3;
}

/**
 * The key of the page transition boundary in the root layout. A navigation animates exactly when the
 * key changes, so query-string changes (filters, the timeline view), server actions, and refreshes on
 * the same page never animate. Admin pages share one key: moving between editors is instant, and
 * their nested layout keeps its state.
 */
export function pageTransitionKey(pathname: string): string {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "/admin";
  return pathname;
}
