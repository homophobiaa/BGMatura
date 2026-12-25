import Link from "next/link";

import { SharedElement } from "@/features/learning/components/shared-element";
import { WorkScene } from "@/features/scenes/components/work-scene";
import { sceneArchClass, sceneForExam } from "@/features/scenes/scene-names";
import { classificationLabels, type ExamClassification } from "../exam-presentation";
import { examStartPath } from "../exam-paths";
import { ExamFacts, isPartOfMatura, type ExamFigures } from "./exam-facts";

export interface ExamCardData extends ExamFigures {
  readonly id: string;
  readonly title: string;
  readonly classification: ExamClassification;
  readonly targetYear: number;
}

/** One exam as a booklet: its own picture, its name, and the numbers a student chooses by. */
export function ExamCard({ exam }: { exam: ExamCardData }) {
  return <li className="exam-booklet">
    <WorkScene name={sceneForExam(exam.id)} className={sceneArchClass} />
    <div className="min-w-0">
      <SharedElement kind="exam" slug={exam.id} part="title">
        <h2 className="text-[1.75rem] leading-tight [overflow-wrap:anywhere]"><Link href={examStartPath(exam.id)} prefetch={true}>{exam.title}</Link></h2>
      </SharedElement>
      <p className="mt-1 text-muted">{classificationLabels[exam.classification].label} · формат {exam.targetYear}</p>
      {isPartOfMatura(exam) && <p className="mt-1 font-semibold">Само част от матурата</p>}
      <ExamFacts exam={exam} />
    </div>
  </li>;
}
