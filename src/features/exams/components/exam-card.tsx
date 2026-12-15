import { ArrowRight, Clock, ListChecks, PenLine, Target } from "lucide-react";
import Link from "next/link";

import { staggerDelay } from "@/lib/motion";
import {
  classificationLabels, countPoints, countTasks, formatDuration, verificationLabels,
  type ExamClassification, type ExamVerification,
} from "../exam-presentation";
import { examStartPath } from "../exam-paths";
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
    <li
      className={`group relative flex min-w-0 flex-col gap-5 rounded-lg border border-transparent bg-surface-card p-4 transition-colors hover:border-border-control md:p-6 ${revealOnEnter}`}
      style={{ transitionDelay: `${staggerDelay(index)}ms` }}
    >
      <div className="flex flex-wrap gap-2">
        <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">{classificationLabels[exam.classification].label}</span>
        <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">{verificationLabels[exam.verification].label}</span>
        <span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">Матура {exam.targetYear}</span>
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
        <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-(--duration-fast) ease-standard group-hover:translate-x-(--motion-distance-xs) motion-reduce:transition-none" />
      </Link>
    </li>
  );
}

function Fact({ icon, term, value }: { icon: React.ReactNode; term: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="mt-0.5 text-primary [&_svg]:size-4">{icon}</span>
      <div>
        <dt className="text-muted">{term}</dt>
        <dd className="font-medium text-ink">{value}</dd>
      </div>
    </div>
  );
}
