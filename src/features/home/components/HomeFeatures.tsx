import { ArrowRight, CircleCheck, CircleX, Clock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { demoExplanation, demoLesson, demoResult } from "../study-loop-demo";
import styles from "./home.module.css";
import { DemoCountdown, DemoNavigator, DemoQuestion } from "./StudyLoopDemos";

/**
 * „Какво те чака“: four features of the product, each with a live preview built from the real
 * answering components and the synthetic demo data. Previews are pictures: `inert`, labelled
 * „Демо“, and described by the feature text beside them. Only the demo clock can be stopped,
 * because a changing clock needs a stop control (DESIGN.md 10.5).
 */

interface Feature {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly text: string;
  readonly links: readonly { href: string; label: string }[];
  readonly preview: ReactNode;
  /** Layout slot in the bento grid. */
  readonly slot: string | undefined;
}

function PracticePreview() {
  return <div className="flex flex-col gap-4">
    <p className="flex gap-2 rounded-md bg-surface-soft p-3 text-body text-ink">
      <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
      <span><span className="font-semibold text-success">Вярно. </span>{demoExplanation}</span>
    </p>
    <div inert><DemoQuestion graded /></div>
  </div>;
}

function ExamPreview() {
  return <div className="flex flex-col gap-5">
    <DemoCountdown />
    <div inert><DemoNavigator /></div>
  </div>;
}

function ResultPreview() {
  const rows = [
    { Icon: CircleCheck, label: "Вярно", count: demoResult.correctCount, className: "text-success" },
    { Icon: CircleX, label: "Грешно", count: demoResult.incorrectCount, className: "text-error" },
    { Icon: Clock, label: "За самооценка", count: demoResult.selfReviewCount, className: "text-pending" },
  ];
  const percent = Math.round((demoResult.earnedPoints / demoResult.maximumPoints) * 100);
  return <div className="flex flex-wrap items-center gap-6">
    <div className={styles.scoreDial}>
      <svg aria-hidden="true" viewBox="0 0 120 120" className={styles.scoreDialRing}>
        <circle cx="60" cy="60" r="52" className={styles.ringTrack} />
        <circle cx="60" cy="60" r="52" pathLength={100} strokeDasharray={`${percent} 100`} className={cn(styles.ringValue, styles.ringScore)} />
      </svg>
      <p className={styles.scoreDialText}>
        <span className="font-serif text-display-md text-ink">{demoResult.earnedPoints}</span>
        <span className="text-caption text-muted">от {demoResult.maximumPoints} т.</span>
      </p>
    </div>
    <ul className="grid min-w-0 flex-1 gap-2">
      {rows.map(({ Icon, label, count, className }) => <li key={label} className="flex items-center justify-between gap-3 rounded-md bg-surface-soft px-3 py-2">
        <span className={cn("flex items-center gap-2 text-label", className)}><Icon aria-hidden="true" className="size-5" />{label}</span>
        <span className="text-label text-ink tabular-nums">{count}</span>
      </li>)}
    </ul>
  </div>;
}

function LessonPreview() {
  return <div className="flex flex-col gap-3">
    <p className="text-caption text-muted">{demoLesson.context}</p>
    <p className="font-serif text-display-md text-ink">{demoLesson.title}</p>
    <p className="max-w-reading text-body-lg text-ink"><span className={styles.highlight}>{demoLesson.summary}</span></p>
    <ul className="flex flex-wrap gap-2">
      {demoLesson.themes.map((theme) => <li key={theme} className="rounded-pill bg-surface-strong px-3 py-1 text-label text-ink">{theme}</li>)}
    </ul>
  </div>;
}

const features: readonly Feature[] = [
  {
    id: "funkcia-testove", eyebrow: "Тестове", title: "Обяснение към всеки отговор",
    text: "Отговаряш на въпроси по тема и веднага виждаш кое е вярно и защо. Отговорът се проверява на сървъра.",
    links: [{ href: "/testove", label: "Към тестовете" }],
    preview: <PracticePreview />, slot: styles.slotWide,
  },
  {
    id: "funkcia-matura", eyebrow: "Пробна матура", title: "Цял вариант с часовник",
    text: "Часовникът тече, а номерата показват на кои задачи вече си отговорил. Отговорите се запазват сами.",
    links: [{ href: "/matura", label: "Към пробната матура" }],
    preview: <ExamPreview />, slot: styles.slotNarrow,
  },
  {
    id: "funkcia-rezultat", eyebrow: "Преглед", title: "Ясен резултат",
    text: "Тестовите задачи получават точки, грешките са отбелязани, а писмените сравняваш с насоки. Есетата не получават автоматична оценка.",
    links: [],
    preview: <ResultPreview />, slot: styles.slotNarrow,
  },
  {
    id: "funkcia-uroci", eyebrow: "Учи", title: "Уроци, подредени по теми",
    text: "Автори, произведения, теми и насоки за прочит, а в езика – правила с обяснения и примери.",
    links: [{ href: "/literatura", label: "Литература" }, { href: "/balgarski-ezik", label: "Български език" }],
    preview: <LessonPreview />, slot: styles.slotWide,
  },
];

export function HomeFeatures() {
  return <section aria-labelledby="features-title" className={styles.features}>
    <header className={styles.sectionHeader}>
      <p className={styles.eyebrow}>Какво те чака</p>
      <h2 id="features-title" className="text-display-lg">Всичко за матурата на едно място</h2>
      <p className="max-w-reading text-body-lg">Един примерен въпрос по „Под игото“ минава през целия път: урок, упражнение, пробна матура и преглед.</p>
    </header>

    <ul className={styles.bento}>
      {features.map((feature) => <li key={feature.id} aria-labelledby={`${feature.id}-title`} className={cn(styles.featureCard, feature.slot)}>
        <div className={styles.featureText}>
          <p className="text-label text-primary">{feature.eyebrow}</p>
          <h3 id={`${feature.id}-title`} className="text-display-md">{feature.title}</h3>
          <p>{feature.text}</p>
          {feature.links.length > 0 ? <p className="flex flex-wrap gap-x-5">
            {feature.links.map((link) => <Link key={link.href} href={link.href} className={styles.featureLink}>
              {link.label} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>)}
          </p> : null}
        </div>
        <div className={styles.preview}>
          <p className={styles.previewBadge}><span className="rounded-pill bg-surface-card px-3 py-1 text-label text-ink">Демо</span><span className="text-caption text-muted">Пример, не е изпитен материал</span></p>
          <div className={styles.previewFace}>{feature.preview}</div>
        </div>
      </li>)}
    </ul>
  </section>;
}
