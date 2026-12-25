"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";

import { StartExamPanel } from "@/features/exams/components/start-exam-panel";
import { examCatalogPath } from "@/features/exams/exam-paths";

const publicExamSchema = z.object({ id: z.uuid(), durationMinutes: z.number().int().positive() });

const nextSteps = [
  { href: examCatalogPath, label: "Всички пробни матури" },
  { href: "/testove", label: "Упражнения по теми" },
  { href: "/uchi", label: "Учебни материали" },
] as const;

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
    <section aria-labelledby="next-heading" className="space-y-5">
      <h2 id="next-heading">Какво следва</h2>
      {availability.state === "available" && (
        <div className="space-y-2">
          <p>Реши същия вариант отново. Ще бъде нов опит, а този резултат остава.</p>
          <StartExamPanel examId={examId} durationMinutes={availability.durationMinutes} />
        </div>
      )}
      {availability.state === "unavailable" && (
        <p>Този вариант вече не е достъпен за ново решаване. Избери друг от списъка или се упражнявай по теми.</p>
      )}
      <ul className="flex flex-wrap gap-x-8 border-t border-hairline pt-3">{nextSteps.map(({ href, label }) => <li key={href}>
        <Link href={href} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{label}</Link>
      </li>)}</ul>
    </section>
  );
}
