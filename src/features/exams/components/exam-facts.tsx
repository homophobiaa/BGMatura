import { countTasks, formatDuration, formatPoints } from "../exam-presentation";

export interface ExamPart { readonly durationMinutes: number; readonly questionCount: number }

export interface ExamFigures {
  readonly durationMinutes: number;
  readonly questionCount: number;
  readonly objectiveMaximumPoints: number;
  readonly writtenCount: number;
  readonly parts: readonly ExamPart[];
}

/** The whole matura has three parts. Anything shorter must say so (#281). */
const wholeMaturaParts = 3;
export const isPartOfMatura = ({ parts }: Pick<ExamFigures, "parts">): boolean => parts.length < wholeMaturaParts;

/** Time, tasks and points: the three numbers a student chooses by. The points are those of the automatic check only. */
export function ExamFacts({ exam }: { exam: ExamFigures }) {
  return <dl className="exam-facts">
    <div><dt>Време</dt><dd>{formatDuration(exam.durationMinutes)}</dd></div>
    <div><dt>{exam.questionCount === 1 ? "Задача" : "Задачи"}</dt><dd>{exam.questionCount}</dd></div>
    <div><dt>Точки</dt><dd>{formatPoints(exam.objectiveMaximumPoints)}</dd></div>
  </dl>;
}

/** The parts in order, each as wide as its share of the time. */
export function ExamParts({ parts }: { parts: readonly ExamPart[] }) {
  if (parts.length < 2) return null;
  return <ol className="exam-parts" aria-label="Части">{parts.map((part, index) =>
    <li key={index} style={{ flexGrow: part.durationMinutes }}>
      <strong>Част {index + 1}</strong>
      <span>{countTasks(part.questionCount)}</span>
      <span>{formatDuration(part.durationMinutes)}</span>
    </li>)}</ol>;
}
