"use client";

import { useState } from "react";

import { countPhrase } from "@/features/learning/catalog-text";
import { PenSign } from "@/features/questions/components/pen-sign";
import { WorkScene } from "@/features/scenes/components/work-scene";
import { sceneArchClass, sceneForTheme } from "@/features/scenes/scene-names";
import { schoolYearOf } from "@/features/topics/school-year";

import {
  countAvailable, defaultPracticeSize, describeSelection, practiceSizeLimit, sizeOptions,
  type PracticeCatalog, type PracticeCatalogTopic,
} from "../practice-selection";
import { StartPracticeButton } from "./start-practice-button";

const textButtonClass = "inline-flex min-h-11 items-center text-label text-primary underline underline-offset-4 hover:text-primary-active";
const questionsPhrase = (count: number) => countPhrase(count, "въпрос", "въпроса");

/** Some of `ids` added to the chosen ones, or taken out. */
function withIds(chosen: ReadonlySet<string>, ids: readonly string[], add: boolean): ReadonlySet<string> {
  const next = new Set(chosen);
  for (const id of ids) {
    if (add) next.add(id);
    else next.delete(id);
  }
  return next;
}

/** A theme of the literature programme: its picture is the checkbox. It moves while the theme is in the practice. */
function ThemePicture({ topic, checked, included, onChange }: { topic: PracticeCatalogTopic; checked: boolean; included: boolean; onChange: (checked: boolean) => void }) {
  return <label className="theme-choice">
    <span className="relative block">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} aria-label={`${topic.title}, ${questionsPhrase(topic.questionCount)}`} />
      <WorkScene name={sceneForTheme(topic.slug)} className={`theme-choice-picture ${sceneArchClass}`} awake={included} />
      {checked && <span className="theme-choice-sign"><PenSign right className="size-7 text-pen" /></span>}
    </span>
    <span aria-hidden="true" className="mt-3 block font-serif text-[1.0625rem] font-extrabold leading-tight text-ink [overflow-wrap:anywhere] md:text-[1.25rem]">{topic.title}</span>
    <span aria-hidden="true" className="mt-0.5 block text-caption text-muted">{questionsPhrase(topic.questionCount)}</span>
  </label>;
}

/** A topic or a work on one line of a list. */
function ChoiceLine({ title, detail, checked, onChange }: { title: string; detail: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <li className="border-b border-hairline">
    <label className="flex h-full min-h-12 cursor-pointer items-center gap-3 py-2.5">
      <input type="checkbox" className="size-6" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="min-w-0 flex-1 text-body-lg text-ink [overflow-wrap:anywhere]">{title}</span>
      <span className="text-right text-caption text-muted">{detail}</span>
    </label>
  </li>;
}

/**
 * Chooses a practice: any topics and works, and how many questions. With nothing chosen the practice covers
 * everything. The button always says what will start; the server checks the choice again and picks the questions.
 */
export function PracticeChooser({ catalog }: { catalog: PracticeCatalog }) {
  const [topicIds, setTopicIds] = useState<ReadonlySet<string>>(new Set());
  const [workIds, setWorkIds] = useState<ReadonlySet<string>>(new Set());
  // The largest size on offer is remembered as "as many as possible", so it grows with a wider choice.
  const [wantedSize, setWantedSize] = useState(defaultPracticeSize);

  const everything = topicIds.size === 0 && workIds.size === 0;
  const chosenTopics = catalog.topics.filter(({ id }) => topicIds.has(id));
  const chosenWorks = catalog.works.filter(({ id }) => workIds.has(id));
  const available = countAvailable(catalog.groups, topicIds, workIds);
  const size = Math.min(wantedSize, available);
  const options = sizeOptions(available);
  const description = describeSelection(chosenTopics.map(({ title }) => title), chosenWorks.map(({ title }) => title));

  const literature = catalog.topics.filter(({ subject }) => subject === "LITERATURE");
  const language = catalog.topics.filter(({ subject }) => subject === "BULGARIAN_LANGUAGE");
  const themeGroups = [
    { title: "Литература, 11. клас", all: "Целият 11. клас", topics: literature.filter(({ slug }) => schoolYearOf(slug) === 11) },
    { title: "Литература, 12. клас", all: "Целият 12. клас", topics: literature.filter(({ slug }) => schoolYearOf(slug) === 12) },
  ].filter(({ topics }) => topics.length > 0);
  const lineGroups = [
    { title: "Други теми по литература", all: "Всички", topics: literature.filter(({ slug }) => schoolYearOf(slug) === null) },
    { title: "Български език", all: "Целият български език", topics: language },
  ].filter(({ topics }) => topics.length > 0);

  const setTopics = (ids: readonly string[], add: boolean) => setTopicIds((chosen) => withIds(chosen, ids, add));

  function groupHeading({ title, all, topics }: { title: string; all: string; topics: PracticeCatalogTopic[] }) {
    const ids = topics.map(({ id }) => id);
    const allChosen = ids.every((id) => topicIds.has(id));
    return <div className="flex flex-wrap items-baseline justify-between gap-x-6">
      <h2>{title}</h2>
      {ids.length > 1 && <button type="button" className={textButtonClass} aria-pressed={allChosen} onClick={() => setTopics(ids, !allChosen)}>{all}</button>}
    </div>;
  }

  return <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_21rem]">
    <div className="practice-choices min-w-0 space-y-12">
      {themeGroups.map((group) => <section key={group.title} aria-label={group.title} className="space-y-5">
        {groupHeading(group)}
        <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-5 md:grid-cols-5">{group.topics.map((topic) => <li key={topic.id}>
          <ThemePicture topic={topic} checked={topicIds.has(topic.id)} included={everything || topicIds.has(topic.id)} onChange={(checked) => setTopics([topic.id], checked)} />
        </li>)}</ul>
      </section>)}

      {lineGroups.map((group) => <section key={group.title} aria-label={group.title} className="space-y-3">
        {groupHeading(group)}
        <ul className="grid border-t border-hairline md:grid-cols-2 md:gap-x-10">{group.topics.map(({ id, title, questionCount }) =>
          <ChoiceLine key={id} title={title} detail={questionsPhrase(questionCount)} checked={topicIds.has(id)} onChange={(checked) => setTopics([id], checked)} />)}</ul>
      </section>)}

      {/* Closed at first: most practices are by topic, and the works are many. */}
      {catalog.works.length > 0 && <section aria-label="Отделни произведения" className="folds"><details>
        <summary><h2>Отделни произведения</h2><span className="ml-auto text-muted">{workIds.size > 0 ? `избрани ${workIds.size} от ${catalog.works.length}` : catalog.works.length}</span></summary>
        <ul className="grid border-t border-hairline md:grid-cols-2 md:gap-x-10">{catalog.works.map(({ id, title, author, questionCount }) =>
          <ChoiceLine key={id} title={title} detail={`${author} · ${questionCount}`} checked={workIds.has(id)}
            onChange={(checked) => setWorkIds((chosen) => withIds(chosen, [id], checked))} />)}</ul>
      </details></section>}
    </div>

    <section aria-label="Твоето упражнение" className="practice-order">
      <div className="hidden lg:block">
        <p className="font-hand text-note text-pen">Твоето упражнение</p>
        <p className="mt-1 font-serif text-title text-ink">{everything ? "Всички теми" : [...chosenTopics, ...chosenWorks].map(({ title }) => title).join(", ")}</p>
      </div>
      <div className="flex min-h-11 items-center justify-between gap-4 lg:mt-1">
        <p role="status" className="text-caption text-muted">Налични: {questionsPhrase(available)}</p>
        {!everything && <button type="button" className={textButtonClass} onClick={() => { setTopicIds(new Set()); setWorkIds(new Set()); }}>Изчисти избора</button>}
      </div>
      <fieldset className="border-0 p-0 lg:mt-3">
        <legend className="sr-only lg:not-sr-only lg:mb-2 lg:text-label lg:text-ink">Колко въпроса?</legend>
        <div className="flex gap-2">{options.map((option, index) => {
          const largest = index === options.length - 1;
          return <label key={option} className="size-choice">
            <input type="radio" name="size" checked={size === option} onChange={() => setWantedSize(largest ? practiceSizeLimit : option)}
              aria-label={questionsPhrase(option)} />
            <span aria-hidden="true">{option}</span>
          </label>;
        })}</div>
      </fieldset>
      <StartPracticeButton className="mt-3 h-auto w-full whitespace-normal py-3 text-center lg:mt-5" label={`Започни ${questionsPhrase(size)} по ${description}`}
        from={{ topicIds: [...topicIds], workIds: [...workIds], size }} />
    </section>
  </div>;
}
