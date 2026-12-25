import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PracticeSession } from "@/features/practice/components/practice-session";

export const metadata: Metadata = { title: "Упражнение", robots: { index: false, follow: false } };

/** The attempt itself is read in the browser with its HttpOnly cookie, which is scoped to the attempt API. */
export default async function PracticeSessionPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  if (!z.uuid().safeParse(attemptId).success) notFound();
  return <PracticeSession attemptId={attemptId} />;
}
