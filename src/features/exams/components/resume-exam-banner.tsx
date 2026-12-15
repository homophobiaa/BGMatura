"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Hourglass } from "lucide-react";

import { activeExamSnapshot, isResumable, readActiveExamRecord, subscribeToActiveExam } from "../active-exam-record";
import { examAttemptPath } from "../exam-paths";

/**
 * The way back to an exam started in this browser and not yet finished. It renders nothing on the server
 * and when there is no such exam, so the catalog stays the same for everyone else.
 */
export function ResumeExamBanner() {
  // The snapshot is the stored string, which only changes when the record does.
  const stored = useSyncExternalStore(subscribeToActiveExam, activeExamSnapshot, () => "");
  const record = stored ? readActiveExamRecord() : null;
  // eslint-disable-next-line react-hooks/purity -- the deadline check needs the current time; a stale render only delays hiding the banner.
  if (!isResumable(record, Date.now())) return null;

  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-primary bg-surface-soft p-4 transition-opacity duration-(--duration-base) ease-standard starting:opacity-0 md:p-6">
      <p className="flex items-start gap-3">
        <Hourglass aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        <span><span className="font-medium text-ink">Имаш започната матура:</span> {record.title}. Времето ѝ продължава да тече.</span>
      </p>
      <Link href={examAttemptPath(record.attemptId)} className="inline-flex min-h-11 items-center rounded-md bg-primary px-5 py-3 text-label text-on-primary hover:bg-primary-active">Продължи матурата</Link>
    </div>
  );
}
