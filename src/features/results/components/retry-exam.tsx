"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { StartExamPanel } from "@/features/exams/components/start-exam-panel";
import { examCatalogPath } from "@/features/exams/exam-paths";

const publicExamSchema = z.object({ id: z.uuid(), durationMinutes: z.number().int().positive() });

type Availability = { state: "checking" } | { state: "available"; durationMinutes: number } | { state: "unavailable" };

/**
 * Another try at the same variant, as a brand new attempt: the finished result stays as it is. The
 * variant is checked again first, because it may have been unpublished since.
 */
export function RetryExam({ examId }: { examId: string }) {
  const [availability, setAvailability] = useState<Availability>({ state: "checking" });

  useEffect(() => {
    let active = true;
    void fetch(`/api/exams/${encodeURIComponent(examId)}`, { cache: "no-store" })
      .then(async (response) => response.ok ? publicExamSchema.parse(await response.json()) : null)
      .catch(() => null)
      .then((exam) => {
        if (!active) return;
        setAvailability(exam ? { state: "available", durationMinutes: exam.durationMinutes } : { state: "unavailable" });
      });
    return () => { active = false; };
  }, [examId]);

  return (
    <section aria-labelledby="next-heading" className="space-y-4 rounded-lg bg-surface-soft p-4 md:p-6">
      <h2 id="next-heading" className="text-title">Какво следва</h2>
      {availability.state === "available" && (
        <div className="space-y-2">
          <p>Реши същия вариант отново. Ще бъде нов опит, а този резултат остава.</p>
          <StartExamPanel examId={examId} durationMinutes={availability.durationMinutes} />
        </div>
      )}
      {availability.state === "unavailable" && (
        <p>Този вариант вече не е достъпен за ново решаване. Избери друг от списъка или се упражнявай по теми.</p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="secondary"><Link href={examCatalogPath}>Всички пробни матури</Link></Button>
        <Button asChild variant="secondary"><Link href="/testove">Упражнения по теми</Link></Button>
        <Button asChild variant="secondary"><Link href="/uchi">Учебни материали</Link></Button>
      </div>
    </section>
  );
}
