import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { getSignedInUser } from "@/features/admin/server/authorization";
import { hasAdminConfiguration } from "@/features/admin/server/environment";
import { attemptViewSchema } from "@/features/attempts/attempt-view";
import { AttemptError } from "@/features/attempts/server/errors";
import { readAttempt } from "@/features/attempts/server/session";
import { FinishedResult } from "@/features/results/components/finished-result";

export const metadata: Metadata = { title: "Резултат", robots: { index: false, follow: false } };

/** A result the student has kept: the same page as after the exam, read through the account instead of the browser's token. */
export default async function HistoryEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = hasAdminConfiguration() ? await getSignedInUser(new Headers(await headers())).catch(() => null) : null;
  if (user === null) redirect(`/vhod?next=/istoriya/${encodeURIComponent(id)}`);

  const attempt = await readAttempt({ id, userId: user.id }).catch((error: unknown) => {
    if (error instanceof AttemptError) notFound();
    throw error;
  });
  // An attempt in progress has no result yet, and is never in the list.
  if (attempt.state === "ACTIVE") notFound();
  // The same shape, with dates as text, that the browser gets from the attempt API.
  return <FinishedResult saved view={attemptViewSchema.parse(JSON.parse(JSON.stringify(attempt)))} />;
}
