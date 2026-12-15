import { examProblemGroups, type ExamProblems } from "../exam-draft";

/** Publication problems grouped by field and question, in exam order and in Bulgarian. */
export function ExamProblemList({ problems, id }: { problems: ExamProblems; id?: string }) {
  const groups = examProblemGroups(problems);
  if (groups.length === 0) return null;
  return <ul id={id} className="space-y-2">
    {groups.map((group) => <li key={group.key} className="text-caption">
      <span className="text-label text-ink">{group.label}: </span>
      {group.messages.join(" ")}
    </li>)}
  </ul>;
}
