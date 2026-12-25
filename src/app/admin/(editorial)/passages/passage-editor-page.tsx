import "server-only";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Feedback } from "@/components/ui/feedback";
import { PassageForm, type PassageFormRecord } from "@/features/admin/components/passage-form";

/** Shared body of the "new" and "edit" passage pages. */
export function PassageEditorPage({ record, created }: { record: PassageFormRecord | undefined; created: boolean }) {
  const title = record ? "Редакция на текст" : "Нов текст";
  return <section className="max-w-reading space-y-6">
    <Breadcrumbs items={[{ label: "Администрация", href: "/admin" }, { label: "Текстове", href: "/admin/passages" }, { label: title }]} />
    <h1>{title}</h1>
    {created && <Feedback tone="success">Черновата е създадена. Можеш да продължиш с редакцията.</Feedback>}
    <PassageForm record={record} />
  </section>;
}
