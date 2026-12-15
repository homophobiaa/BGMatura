import type { Metadata } from "next";
import { AdminAuthControl } from "@/features/admin/components/auth-controls";
import { hasAdminConfiguration } from "@/features/admin/server/environment";
import { Feedback } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { localEditorEmail } from "@/features/admin/server/local-sign-in";

export const metadata: Metadata = { title: "Вход за редактори — BG Matura", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const parameters = await searchParams;
  return <section className="max-w-reading space-y-6"><h1>Вход за редактори</h1>
    <p>Достъпът е само за одобрени редактори. Учебните материали не изискват регистрация.</p>
    {parameters.error && <Feedback tone="error">Нямаш достъп до администрацията или входът е прекъснат.</Feedback>}
    {hasAdminConfiguration() ? <AdminAuthControl mode="login" /> : <Feedback>Входът за редактори временно не е настроен.</Feedback>}
    <LocalEditorSignIn />
  </section>;
}

/** Shown only on a local development server; see `local-sign-in.ts` for every condition. */
function LocalEditorSignIn() {
  const email = localEditorEmail();
  if (!email) return null;
  return <form method="post" action="/api/dev/editor-sign-in" className="space-y-3 rounded-lg border border-dashed border-hairline p-4">
    <p className="text-caption text-muted">Само за локална разработка: влизаш като <span className="text-ink">{email}</span> без Google.</p>
    <Button type="submit" variant="secondary">Влез като локален редактор</Button>
  </form>;
}
