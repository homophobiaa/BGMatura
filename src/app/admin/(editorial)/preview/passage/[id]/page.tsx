import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Feedback } from "@/components/ui/feedback";
import { editorialEditPath, publicationStatusLabels } from "@/features/admin/learning-kind-labels";
import { requireAdminPage } from "@/features/admin/server/page-authorization";
import { readPassageForEditor } from "@/features/admin/server/passage-editing";
import { PassagePanel } from "@/features/passages/components/passage-panel";

export const metadata: Metadata = { title: "Преглед на текст — BG Matura", robots: { index: false, follow: false } };

export default async function PassagePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { requestHeaders } = await requireAdminPage();
  const passage = await readPassageForEditor(id, requestHeaders);
  if (!passage) notFound();
  return <article className="max-w-reading space-y-6">
    <Breadcrumbs items={[{ label: "Текстове", href: "/admin/passages" }, { label: "Редакция", href: editorialEditPath("passage", id) }, { label: "Преглед" }]} />
    <h1>Преглед на текст</h1>
    <Feedback tone="warning">Редакторски преглед · {publicationStatusLabels[passage.status]}. Това не е публична страница.</Feedback>
    <PassagePanel label="Както го вижда ученикът до въпроса"
      passages={[{ id, title: passage.title, content: passage.content, attribution: passage.provenance.attribution || null, image: passage.image }]} />
  </article>;
}
