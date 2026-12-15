import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ExamResult } from "@/features/results/components/exam-result";

export const metadata: Metadata = { title: "Резултат — BG Matura", robots: { index: false, follow: false } };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Like the exam page, the result is read in the browser: the attempt cookie is scoped to the attempt API. */
export default async function ResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  if (!uuid.test(attemptId)) notFound();
  return <ExamResult attemptId={attemptId} />;
}
