import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { WrittenSelfReview } from "@/features/questions/components/WrittenSelfReview";
import { CircleCheckIcon } from "@/features/questions/components/feedback-icons";
import { cn } from "@/lib/utils";

import { demoExplanation, demoLesson, demoSelfReview } from "../study-loop-demo";
import { DemoCountdown, DemoNavigator, DemoQuestion } from "./StudyLoopDemos";
import styles from "./storyboard.module.css";

/**
 * The study loop as a storyboard (issue #183): one demo question card goes through Учи, Тестове,
 * обратна връзка, Пробна матура, and Преглед. The markup is the finished stacked list of steps;
 * `storyboard.module.css` pins it and scrubs the hand-overs with the scroll when motion is welcome.
 * Choreography and the reasons behind it: documentation/FEATURES/home-sequence.md.
 */

interface StoryStep {
  readonly id: string;
  readonly label: string;
  readonly title: string;
  readonly caption: string;
  readonly links: readonly { href: string; label: string }[];
  readonly card: ReactNode;
}

/** Each step's own timeline and indicator class; CSS needs a fixed name per step. */
const stepClasses = [styles.step1, styles.step2, styles.step3, styles.step4, styles.step5];
const navItemClasses = [styles.navItem1, styles.navItem2, styles.navItem3, styles.navItem4, styles.navItem5];

function LessonCard() {
  return <div className="flex flex-col gap-4">
    <p className="text-caption text-muted">{demoLesson.context}</p>
    <p className="font-serif text-display-md text-ink">{demoLesson.title}</p>
    <p className="max-w-reading text-body-lg text-ink"><span className={styles.highlight}>{demoLesson.summary}</span></p>
    <ul className="flex flex-wrap gap-2">
      {demoLesson.themes.map((theme) => <li key={theme} className="rounded-pill bg-surface-strong px-3 py-1 text-label text-ink">{theme}</li>)}
    </ul>
  </div>;
}

function FeedbackCard() {
  // The explanation comes first, so it stays in view when a short pinned card cuts off the options.
  return <div className="flex flex-col gap-4">
    <p className={cn(styles.explanation, "flex gap-2 rounded-md bg-canvas p-3 text-body text-ink")}>
      <CircleCheckIcon className="mt-0.5 size-5 shrink-0 text-success" />
      <span><span className="font-semibold text-success">Вярно. </span>{demoExplanation}</span>
    </p>
    <DemoQuestion graded />
  </div>;
}

function ExamCard() {
  return <div className="flex flex-col gap-4">
    <DemoCountdown />
    <div inert><DemoNavigator /></div>
  </div>;
}

function ReviewCard() {
  return <WrittenSelfReview status="self-review" prompt={demoSelfReview.prompt} submittedText={demoSelfReview.submittedText}
    referenceGuidance={demoSelfReview.referenceGuidance} rubric={demoSelfReview.rubric} />;
}

const steps: readonly StoryStep[] = [
  {
    id: "stapka-uchi", label: "Учи", title: "Започни с урока",
    caption: "Прочети за автора и творбата, преди да решаваш задачи. Уроците са подредени по теми.",
    links: [{ href: "/literatura", label: "Литература" }, { href: "/balgarski-ezik", label: "Български език" }],
    card: <LessonCard />,
  },
  {
    id: "stapka-testove", label: "Тестове", title: "Провери се с въпрос",
    caption: "Отговаряй на въпроси по темата, която току-що си учил. Можеш да мислиш колкото ти трябва.",
    links: [{ href: "/testove", label: "Към тестовете" }],
    card: <div inert><DemoQuestion /></div>,
  },
  {
    id: "stapka-obratna-vrazka", label: "Обратна връзка", title: "Виж защо",
    caption: "Отговорът се проверява на сървъра. Виждаш кое е вярно и кратко обяснение.",
    links: [],
    card: <div inert><FeedbackCard /></div>,
  },
  {
    id: "stapka-probna-matura", label: "Пробна матура", title: "Опитай с време",
    caption: "В пробната матура часовникът тече, а навигацията показва на кои въпроси вече си отговорил.",
    links: [{ href: "/matura", label: "Към пробната матура" }],
    card: <ExamCard />,
  },
  {
    id: "stapka-pregled", label: "Преглед", title: "Прегледай и сравни",
    caption: "След като предадеш, сравняваш писмените си отговори с насоките. Есетата не получават автоматична оценка.",
    links: [],
    card: <div inert><ReviewCard /></div>,
  },
];

/** The step titles, in order, for the homepage's own list of steps. */
export const storyStepLinks = steps.map(({ id, label }) => ({ href: `#${id}`, label }));

function StepNavigation() {
  return <nav aria-labelledby="storyboard-steps" className={styles.nav}>
    <h3 id="storyboard-steps" className="sr-only">Стъпки</h3>
    <ol className={styles.navList}>
      {steps.map((step, index) => <li key={step.id}>
        <a href={`#${step.id}`} className={cn(styles.navItem, navItemClasses[index])}>
          <span aria-hidden="true" className={styles.navNumber}>{index + 1}</span>
          <span className={styles.navLabel}>{step.label}</span>
        </a>
      </li>)}
    </ol>
    <span aria-hidden="true" className={styles.progress} />
  </nav>;
}

function StepControls({ index }: { index: number }) {
  const previous = steps[index - 1];
  const next = steps[index + 1];
  return <div className="flex flex-wrap gap-2">
    {previous ? <a href={`#${previous.id}`} className={styles.stepButton}><ArrowLeft aria-hidden="true" />Назад<span className="sr-only">: {previous.label}</span></a> : null}
    {next ? <a href={`#${next.id}`} className={cn(styles.stepButton, styles.stepButtonNext)}>Напред<span className="sr-only">: {next.label}</span><ArrowRight aria-hidden="true" /></a> : null}
  </div>;
}

export function StudyLoopStoryboard() {
  return <section id="kak-raboti" aria-labelledby="storyboard-title" className={styles.storyboard}>
    <header className={styles.intro}>
      <p className="text-caption text-muted">Как работи</p>
      <h2 id="storyboard-title" className="text-display-lg">Един въпрос, целият път</h2>
      <p className="max-w-reading text-body-lg">Проследи един примерен въпрос от урока до прегледа на отговорите.</p>
    </header>

    <StepNavigation />

    <ol className={styles.steps}>
      {steps.map((step, index) => <li key={step.id} id={step.id} aria-labelledby={`${step.id}-title`} className={cn(styles.step, stepClasses[index])}>
        <div className={styles.stage}>
          <div className={styles.caption}>
            <p className="text-label text-primary">Стъпка {index + 1} от {steps.length} · {step.label}</p>
            <h3 id={`${step.id}-title`} className="text-display-md">{step.title}</h3>
            <p className="max-w-reading text-body-lg">{step.caption}</p>
            {step.links.length > 0 ? <ul className="flex flex-wrap gap-x-4">
              {step.links.map((link) => <li key={link.href}><Link href={link.href} className={styles.link}>{link.label}</Link></li>)}
            </ul> : null}
            <StepControls index={index} />
          </div>
          <div className={styles.card}>
            <p className={styles.cardBadge}><span className="rounded-pill bg-canvas px-3 py-1 text-label text-ink">Демо</span><span className="text-caption text-muted">Пример, не е изпитен материал</span></p>
            <div className={styles.face}>{step.card}</div>
          </div>
        </div>
      </li>)}
    </ol>
  </section>;
}
