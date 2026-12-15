import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ExamWorkspace } from "@/features/exams/components/exam-workspace";

export const metadata: Metadata = { title: "Пробна матура — BG Matura", robots: { index: false, follow: false } };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The attempt's access cookie is scoped to its API path, so this page cannot read the attempt on the
 * server. It renders the client workspace, which loads the attempt through the API.
 */
export default async function ExamAttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  if (!uuid.test(attemptId)) notFound();
  return <ExamWorkspace attemptId={attemptId} />;
}
