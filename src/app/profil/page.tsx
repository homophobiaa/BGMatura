import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { History, LogOut, ShieldCheck, Trash2 } from "lucide-react";

import { heroLinkClass, PageHero } from "@/components/page-hero";

import { DeleteAccountControl } from "@/features/account/components/delete-account-control";
import { StudentAuthControl } from "@/features/account/components/student-auth-control";
import { getSignedInUser } from "@/features/admin/server/authorization";
import { hasAdminConfiguration } from "@/features/admin/server/environment";

export const metadata: Metadata = { title: "Моят профил — BG Matura", robots: { index: false, follow: false } };

export default async function ProfilePage() {
  const user = hasAdminConfiguration() ? await getSignedInUser(new Headers(await headers())).catch(() => null) : null;
  if (user === null) redirect("/vhod?next=/profil");

  return (
    <article className="space-y-8">
      <PageHero eyebrow="Профил" title="Моят профил" illustration="letter"
        lede={<>Влязъл си като {user.name}.</>}
        actions={<Link href="/istoriya" className={heroLinkClass}><History aria-hidden="true" className="size-4" />Моята история</Link>} />

      <div className="enter-stagger grid gap-4 md:grid-cols-2">
        <section aria-labelledby="kept" className="flex gap-4 rounded-lg border border-hairline bg-surface-card p-4 md:col-span-2 md:p-6">
          <span aria-hidden="true" className="icon-badge"><ShieldCheck /></span>
          <div className="max-w-reading space-y-2">
            <h2 id="kept" className="text-title">Какво пазим за теб</h2>
            <p>Само името и потвърдения имейл от Google, и резултатите, които си запазил. Повече в <Link href="/poveritelnost" className="text-primary underline underline-offset-4">известието за поверителност</Link>.</p>
          </div>
        </section>

        <section aria-labelledby="leave" className="flex gap-4 rounded-lg border border-hairline bg-surface-card p-4 md:p-6">
          <span aria-hidden="true" className="icon-badge"><LogOut /></span>
          <div className="min-w-0 space-y-3">
            <h2 id="leave" className="text-title">Изход</h2>
            <p className="text-muted">Резултатите ти остават запазени за следващия вход.</p>
            <StudentAuthControl mode="logout" returnTo="/" />
          </div>
        </section>

        <section aria-labelledby="remove" className="flex gap-4 rounded-lg border border-hairline bg-surface-card p-4 md:p-6">
          <span aria-hidden="true" className="icon-badge text-error"><Trash2 /></span>
          <div className="min-w-0 space-y-3">
            <h2 id="remove" className="text-title">Изтриване</h2>
            <p className="text-muted">Изтрива профила и всички запазени резултати.</p>
            <DeleteAccountControl />
          </div>
        </section>
      </div>
    </article>
  );
}
