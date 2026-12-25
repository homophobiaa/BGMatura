import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdminPage } from "@/features/admin/server/page-authorization";
import { readPassageForEditor } from "@/features/admin/server/passage-editing";
import { PassageEditorPage } from "../passage-editor-page";

export const metadata: Metadata = { title: "Редакция на текст — BG Matura", robots: { index: false, follow: false } };

export default async function EditPassagePage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { requestHeaders } = await requireAdminPage();
  const record = await readPassageForEditor(id, requestHeaders);
  if (!record) notFound();
  return <PassageEditorPage record={record} created={(await searchParams).created === "1"} />;
}
