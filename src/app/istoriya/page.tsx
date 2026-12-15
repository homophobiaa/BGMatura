import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRound } from "lucide-react";

import { heroLinkClass, PageHero } from "@/components/page-hero";
import { Feedback } from "@/components/ui/feedback";
import { HistoryList } from "@/features/account/components/history-list";
import { getSignedInUser } from "@/features/admin/server/authorization";
import { hasAdminConfiguration } from "@/features/admin/server/environment";
import { listStudentHistory } from "@/features/attempts/server/history";

export const metadata: Metadata = { title: "Моята история — BG Matura", robots: { index: false, follow: false } };

export default async function HistoryPage() {
  const user = hasAdminConfiguration() ? await getSignedInUser(new Headers(await headers())).catch(() => null) : null;
  if (user === null) redirect("/vhod?next=/istoriya");
  const page = await listStudentHistory(user.id).catch(() => null);

  return (
    <article className="space-y-8">
      <PageHero eyebrow="Профил" title="Моята история" illustration="checklist"
        lede="Резултатите, които си запазил, най-новите първи."
        actions={<Link href="/profil" className={heroLinkClass}><UserRound aria-hidden="true" className="size-4" />Моят профил</Link>} />
      {page === null
        ? <Feedback tone="error">Не успяхме да заредим историята ти. Опитай отново след малко.</Feedback>
        : <HistoryList initialItems={page.items} initialCursor={page.nextCursor} />}
    </article>
  );
}
