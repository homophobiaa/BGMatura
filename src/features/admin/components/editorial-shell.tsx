import type { ReactNode } from "react";
import { AdminAuthControl } from "./auth-controls";
import { AdminNavigation } from "./admin-navigation";

interface EditorialShellProps {
  readonly admin: { readonly name: string | null; readonly email: string };
  readonly children: ReactNode;
}

/**
 * Identity, sign-out and navigation around every editorial page. The `(editorial)` layout uses it, and so
 * does the admin start page, which lives outside that route group so it can explain to a signed-in student
 * why administration is closed instead of redirecting them. It renders only; callers authorize first.
 */
export function EditorialShell({ admin, children }: EditorialShellProps) {
  return <div className="space-y-8">
    <header className="space-y-4 rounded-lg bg-surface-soft p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-label text-primary">Редакторски режим</p>
          <p className="text-caption text-muted [overflow-wrap:anywhere]">Влязъл: {admin.name || admin.email} ({admin.email})</p>
        </div>
        <AdminAuthControl mode="logout" />
      </div>
      <AdminNavigation />
    </header>
    {/* Each page fades and rises in once, within `base` (src/app/micro-interactions.css). */}
    <div className="admin-page-enter">{children}</div>
  </div>;
}
