"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, ListChecks, Timer } from "lucide-react";
import { z } from "zod";

import { StartExamPanel } from "@/features/exams/components/start-exam-panel";
import { examCatalogPath } from "@/features/exams/exam-paths";

const publicExamSchema = z.object({ id: z.uuid(), durationMinutes: z.number().int().positive() });

const nextSteps = [
  { href: examCatalogPath, label: "Всички пробни матури", hint: "Друг вариант с таймер", Icon: Timer },
  { href: "/testove", label: "Упражнения по теми", hint: "Обяснение след всеки отговор", Icon: ListChecks },
  { href: "/uchi", label: "Учебни материали", hint: "Литература и български език", Icon: BookOpen },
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
    <section aria-labelledby="next-heading" className="space-y-4 rounded-2xl border border-hairline bg-surface-soft p-4 md:p-6">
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
      <ul className="grid gap-3 sm:grid-cols-3">
        {nextSteps.map(({ href, label, hint, Icon }) => <li key={href}>
          {/* Colour-only hover: this page is a result review (DESIGN.md 10.1, focus tier). */}
          <Link href={href} className="flex h-full items-center gap-3 rounded-lg border border-hairline bg-canvas p-3 transition-colors duration-(--duration-fast) ease-standard hover:border-border-control hover:bg-surface-card motion-reduce:transition-none">
            <span aria-hidden="true" className="icon-badge"><Icon /></span>
            <span className="min-w-0">
              <span className="block text-label text-primary underline underline-offset-4">{label}</span>
              <span className="block text-caption text-muted">{hint}</span>
            </span>
          </Link>
        </li>)}
      </ul>
    </section>
  );
}
