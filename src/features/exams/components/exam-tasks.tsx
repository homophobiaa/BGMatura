import { Bookmark } from "lucide-react";

import type { PlacedPart } from "../exam-parts";
import { countTasks, formatDuration } from "../exam-presentation";

export interface ExamTask { readonly id: string; readonly answered: boolean; readonly marked: boolean }

function taskName(number: number, { answered, marked }: ExamTask): string {
  return `Задача ${number}, ${answered ? "с отговор" : "без отговор"}${marked ? ", отбелязана" : ""}`;
}

/**
 * Every task of the exam under its part. An empty box waits for an answer, a filled one has it, and a bookmark is the
 * student's own reminder; each box says the same in its accessible name.
 */
export function ExamTasks({ parts, tasks, currentIndex, onNavigate }: {
  parts: readonly PlacedPart[];
  tasks: readonly ExamTask[];
  /** Null while the student reviews before handing in. */
  currentIndex: number | null;
  onNavigate: (index: number) => void;
}) {
  return <nav aria-label="Всички задачи" className="space-y-5">
    {parts.map((part) => {
      const partTasks = tasks.slice(part.start, part.start + part.questionCount);
      return <section key={part.number} aria-label={parts.length > 1 ? `Част ${part.number}` : "Задачи"}>
        {parts.length > 1 && <h2 className="mb-2 flex items-baseline justify-between gap-3 font-sans text-label text-ink">
          Част {part.number}<span className="text-caption font-normal text-muted">{countTasks(part.questionCount)}, {formatDuration(part.durationMinutes)}</span>
        </h2>}
        <ol className="flex flex-wrap gap-2">{partTasks.map((task, offset) => {
          const index = part.start + offset;
          return <li key={task.id}>
            <button type="button" className="question-box exam-task" data-answered={task.answered ? "" : undefined} aria-current={index === currentIndex ? "step" : undefined}
              aria-label={taskName(index + 1, task)} onClick={() => onNavigate(index)}>
              {index + 1}
              {task.marked && <Bookmark aria-hidden="true" className="exam-task-mark" />}
            </button>
          </li>;
        })}</ol>
      </section>;
    })}
  </nav>;
}
