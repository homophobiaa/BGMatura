import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { DeleteAccountControl } from "@/features/account/components/delete-account-control";
import { StudentAuthControl } from "@/features/account/components/student-auth-control";
import { getSignedInUser } from "@/features/admin/server/authorization";
import { hasAdminConfiguration } from "@/features/admin/server/environment";

export const metadata: Metadata = { title: "Моят профил", robots: { index: false, follow: false } };

export default async function ProfilePage() {
  const user = hasAdminConfiguration() ? await getSignedInUser(new Headers(await headers())).catch(() => null) : null;
  if (user === null) redirect("/vhod?next=/profil");

  return <article className="mx-auto max-w-[56rem] space-y-8">
    <header className="space-y-2">
      <h1>Моят профил</h1>
      <p className="font-hand text-note text-pen">{user.name}</p>
    </header>

    <div className="profile-rows">
      <section aria-labelledby="results">
        <h2 id="results" className="text-title">Моята история</h2>
        <div className="space-y-3">
          <p>Всички запазени упражнения и пробни матури, с преглед на всеки отговор.</p>
          <Button asChild><Link href="/istoriya">Виж резултатите</Link></Button>
        </div>
      </section>
      <section aria-labelledby="kept">
        <h2 id="kept" className="text-title">Какво пазим за теб</h2>
        <p>Само името и потвърдения имейл от Google, и резултатите, които си запазил. Повече в <Link href="/poveritelnost" className="text-primary underline underline-offset-4">известието за поверителност</Link>.</p>
      </section>
      <section aria-labelledby="leave">
        <h2 id="leave" className="text-title">Изход</h2>
        <div className="space-y-3">
          <p>Резултатите ти остават запазени за следващия вход.</p>
          <StudentAuthControl mode="logout" returnTo="/" />
        </div>
      </section>
      <section aria-labelledby="remove">
        <h2 id="remove" className="text-title">Изтриване</h2>
        <div className="space-y-3">
          <p>Изтрива профила и всички запазени резултати.</p>
          <DeleteAccountControl />
        </div>
      </section>
    </div>
  </article>;
}
