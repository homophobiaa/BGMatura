import type { Metadata } from "next";
import { requireAdminPage } from "@/features/admin/server/page-authorization";
import { ExamEditorPage } from "../exam-editor-page";

export const metadata: Metadata = { title: "Нова пробна матура — BG Matura", robots: { index: false, follow: false } };

export default async function NewExamPage() {
  const { requestHeaders } = await requireAdminPage();
  return <ExamEditorPage record={undefined} created={false} requestHeaders={requestHeaders} />;
}
