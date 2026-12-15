import "server-only";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Feedback } from "@/components/ui/feedback";
import { ExamForm } from "@/features/admin/components/exam-form";
import type { ExamFormRecord } from "@/features/admin/exam-draft";
import { listExamConfigurationChoices } from "@/features/admin/server/exam-editing";
import { listTopicOptions } from "@/features/admin/server/learning-lists";

/** Shared body of the "new" and "edit" exam pages. */
export async function ExamEditorPage({ record, created, requestHeaders }: { record: ExamFormRecord | undefined; created: boolean; requestHeaders: Headers }) {
  const [configurations, topics] = await Promise.all([listExamConfigurationChoices(requestHeaders), listTopicOptions(requestHeaders)]);
  const title = record ? "Редакция на пробна матура" : "Нова пробна матура";
  return <section className="space-y-6">
    <Breadcrumbs items={[{ label: "Администрация", href: "/admin" }, { label: "Пробни матури", href: "/admin/exams" }, { label: title }]} />
    <h1>{title}</h1>
    {created && <Feedback tone="success">Черновата е създадена. Добави въпроси и ги подреди по разпределението.</Feedback>}
    {configurations.length === 0
      ? <Feedback tone="warning">Още няма конфигурация на матура. Без нея не може да се създаде пробна матура. <Link href="/admin/exams" className="underline underline-offset-4">Към списъка</Link></Feedback>
      : <ExamForm record={record} configurations={configurations} topics={topics.map(({ id, title: topicTitle }) => ({ id, title: topicTitle }))} />}
  </section>;
}
