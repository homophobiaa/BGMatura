import Link from "next/link";
import type { CSSProperties } from "react";

import type { AttemptQuestionView } from "@/features/attempts/attempt-view";
import { StartPracticeButton } from "@/features/practice/components/start-practice-button";
import { resultsByTopic, type TopicResult } from "../outcome";

/** More advice than this is not advice. */
const advisedTopics = 3;
const linksPerTopic = 3;

const rightOf = ({ correct, total }: TopicResult): string => `${correct} от ${total} ${total === 1 ? "вярна" : "верни"}`;

/** What to study next, from the topics with the most mistakes, and then every topic of the exam. */
export function TopicResults({ questions }: { questions: readonly AttemptQuestionView[] }) {
  const topics = resultsByTopic(questions);
  if (topics.length === 0) return null;
  const toStudy = topics.filter(({ correct, total }) => correct < total).slice(0, advisedTopics);

  return <>
    {toStudy.length > 0 && <section aria-labelledby="study-heading" className="space-y-5">
      <h2 id="study-heading">Какво да учиш сега</h2>
      <ol className="study-next">{toStudy.map((topic) => <li key={topic.id}>
        <h3 className="text-[1.5rem] leading-tight [overflow-wrap:anywhere]">{topic.title}</h3>
        <p className="font-hand text-note text-pen">{rightOf(topic)}</p>
        <ul>
          {topic.lessons.slice(0, linksPerTopic).map((lesson) => <li key={lesson.slug}><Link href={`/balgarski-ezik/${encodeURIComponent(lesson.slug)}`}>{lesson.title}</Link></li>)}
          {topic.works.slice(0, linksPerTopic).map((work) => <li key={work.slug}><Link href={`/literatura/${encodeURIComponent(work.slug)}`}>{work.title}</Link></li>)}
        </ul>
        <StartPracticeButton from={{ topicIds: [topic.id] }} label="Упражни темата" variant="secondary" />
      </li>)}</ol>
    </section>}
    <section aria-labelledby="topics-heading" className="space-y-5">
      <h2 id="topics-heading">Резултат по теми</h2>
      <ul className="topic-results">{topics.map((topic) => <li key={topic.id}>
        <span className="min-w-0 text-ink [overflow-wrap:anywhere]">{topic.title}</span>
        <span className="whitespace-nowrap text-muted">{rightOf(topic)}</span>
        <span aria-hidden="true" className="topic-results-bar" style={{ "--share": topic.correct / topic.total } as CSSProperties} />
      </li>)}</ul>
    </section>
  </>;
}
