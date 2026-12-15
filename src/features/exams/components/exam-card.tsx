import { ArrowRight, Clock, ListChecks, PenLine, Target } from "lucide-react";
import Link from "next/link";

import { staggerDelay } from "@/lib/motion";
import {
  classificationLabels, countPoints, countTasks, formatDuration, verificationLabels,
  type ExamClassification, type ExamVerification,
} from "../exam-presentation";
import { examStartPath } from "../exam-paths";
import { DurationDial } from "./duration-dial";
import { revealOnEnter } from "./reveal";

export interface ExamCardData {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly classification: ExamClassification;
  readonly verification: ExamVerification;
  readonly targetYear: number;
  readonly durationMinutes: number;
  readonly questionCount: number;
  readonly objectiveMaximumPoints: number;
  readonly writtenCount: number;
}

/** One curated exam in the catalog: what it is, how long it takes, and the way into its instructions. */
export function ExamCard({ exam, index }: { exam: ExamCardData; index: number }) {
  const titleId = `exam-${exam.id}`;
  return (
    <li className={`min-w-0 ${revealOnEnter}`} style={{ transitionDelay: `${staggerDelay(index)}ms` }}>
      <div className="card-lift group flex h-full flex-col gap-5 rounded-lg bg-surface-card p-4 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">{classificationLabels[exam.classification].label}</span>
            <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">{verificationLabels[exam.verification].label}</span>
            <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">Матура {exam.targetYear}</span>
          </div>
          <DurationDial minutes={exam.durationMinutes} className="size-12" />
        </div>

        <div className="space-y-2">
          <h2 id={titleId} className="text-display-md">{exam.title}</h2>
          <p className="line-clamp-3 [overflow-wrap:anywhere]">{exam.description}</p>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-caption sm:grid-cols-4">
          <Fact icon={<Clock aria-hidden="true" />} term="Време" value={formatDuration(exam.durationMinutes)} />
          <Fact icon={<ListChecks aria-hidden="true" />} term="Задачи" value={countTasks(exam.questionCount)} />
          <Fact icon={<Target aria-hidden="true" />} term="Автоматично" value={countPoints(exam.objectiveMaximumPoints)} />
          <Fact icon={<PenLine aria-hidden="true" />} term="Писмени" value={exam.writtenCount === 0 ? "няма" : countTasks(exam.writtenCount)} />
        </dl>

        <Link
          href={examStartPath(exam.id)}
          aria-describedby={titleId}
          className="mt-auto inline-flex min-h-11 items-center gap-2 self-start text-label text-primary underline underline-offset-4 after:absolute after:inset-0 after:rounded-lg after:content-['']"
        >
          Виж инструкциите
          <ArrowRight aria-hidden="true" className="card-arrow size-4" />
        </Link>
      </div>
    </li>
  );
}

function Fact({ icon, term, value }: { icon: React.ReactNode; term: string; value: string }) {
  return (
    // dt and dd must be direct children of the group, so the icon sits inside the term.
    <div>
      <dt className="flex items-center gap-2 text-muted"><span className="text-primary [&_svg]:size-4">{icon}</span>{term}</dt>
      <dd className="pl-6 font-medium text-ink">{value}</dd>
    </div>
  );
}
