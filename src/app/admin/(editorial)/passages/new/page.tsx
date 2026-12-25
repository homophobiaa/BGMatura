import type { Metadata } from "next";
import { requireAdminPage } from "@/features/admin/server/page-authorization";
import { PassageEditorPage } from "../passage-editor-page";

export const metadata: Metadata = { title: "Нов текст — BG Matura", robots: { index: false, follow: false } };

export default async function NewPassagePage() {
  await requireAdminPage();
  return <PassageEditorPage record={undefined} created={false} />;
}
