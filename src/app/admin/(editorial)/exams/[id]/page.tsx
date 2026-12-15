import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { readExamForEditor } from "@/features/admin/server/exam-editing";
import { requireAdminPage } from "@/features/admin/server/page-authorization";
import { ExamEditorPage } from "../exam-editor-page";

export const metadata: Metadata = { title: "Редакция на пробна матура — BG Matura", robots: { index: false, follow: false } };

export default async function EditExamPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { requestHeaders } = await requireAdminPage();
  const record = await readExamForEditor(id, requestHeaders);
  if (!record) notFound();
  return <ExamEditorPage record={record} created={(await searchParams).created === "1"} requestHeaders={requestHeaders} />;
}
