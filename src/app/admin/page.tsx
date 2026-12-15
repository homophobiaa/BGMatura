import type { Metadata } from "next";
import Link from "next/link";
import { learningKinds } from "@/features/learning/kinds";
import { learningKindLabels, learningListPath } from "@/features/admin/learning-kind-labels";
import { Feedback } from "@/components/ui/feedback";
import { AdminAuthControl } from "@/features/admin/components/auth-controls";
import { EditorialShell } from "@/features/admin/components/editorial-shell";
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
  return <EditorialShell admin={access.admin}><section className="space-y-6">
    <h1>Администрация</h1>
    <p className="max-w-reading">Избери вид съдържание. Новите записи се създават като чернови и се виждат на сайта едва след публикуване.</p>
    <ul aria-label="Съдържание" className="grid gap-4 md:grid-cols-2">
      {learningKinds.map((kind) => <li key={kind} className="rounded-lg bg-surface-card p-4 md:p-6">
        <h2 className="text-title"><Link href={learningListPath(kind)} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{learningKindLabels[kind].plural}</Link></h2>
        <p>{learningKindLabels[kind].description}</p>
      </li>)}
      <li className="rounded-lg bg-surface-card p-4 md:p-6">
        <h2 className="text-title"><Link href="/admin/questions" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Въпроси</Link></h2>
        <p>Банка с въпроси за упражнения и пробни матури.</p>
      </li>
      <li className="rounded-lg bg-surface-card p-4 md:p-6">
        <h2 className="text-title"><Link href="/admin/exams" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Пробни матури</Link></h2>
        <p>Подредени въпроси от банката с точки по разпределение, преглед и публикуване.</p>
      </li>
    </ul>
  </section></EditorialShell>;
}
