import type { Metadata } from "next";
import { Feedback } from "@/components/ui/feedback";
import { AdminAuthControl } from "@/features/admin/components/auth-controls";
import { EditorialShell } from "@/features/admin/components/editorial-shell";
import { EditorialDashboard } from "@/features/admin/components/editorial-dashboard";
import { readEditorialOverview } from "@/features/admin/server/overview";
import { readAdminPageAccess } from "@/features/admin/server/page-authorization";

export const metadata: Metadata = { title: "Администрация — BG Matura", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const access = await readAdminPageAccess();
  if (access.access === "denied") {
    // Someone who is signed in but is not an editor sees why, instead of being sent round to the sign-in page.
    return <section className="max-w-reading space-y-6"><h1>Администрация</h1>
      <Feedback tone="error">Нямаш достъп до администрацията. Тази част е само за одобрени редактори.</Feedback>
      <p>Влязъл си като {access.user.name}. Учебните материали и упражненията не изискват вход.</p>
      <AdminAuthControl mode="logout" />
    </section>;
  }
  return <EditorialShell admin={access.admin}><EditorialDashboard overview={await readEditorialOverview()} /></EditorialShell>;
}
