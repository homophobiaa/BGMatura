import { CircleCheck } from "lucide-react";

import { formatRemaining } from "@/features/exams/countdown";
import { cn } from "@/lib/utils";

import { demoQuestion, demoRemainingMs, demoResult, demoSelectedOptionId } from "../study-loop-demo";
import styles from "./home.module.css";

/**
 * The homepage hero's composition: a lesson page, the demo question with its answer marked right,
 * the exam clock, and a result, laid over each other like papers on a desk. It is a picture: hidden
 * from assistive technology, never focusable, and every word in it repeats the synthetic demo data
 * of `study-loop-demo.ts`, which the feature section below presents in words.
 *
 * Each paper has two boxes: the outer `.layer` drifts with the scroll (parallax) and the inner
 * `.sheet` arrives once when the page opens, so the two animations never fight over `translate`.
 */

const scorePercent = Math.round((demoResult.earnedPoints / demoResult.maximumPoints) * 100);
/** How much of the clock's ring is left: a picture, not a claim about the real exam's length. */
const timerPercent = 62;

export function HomeHeroArt() {
  return <div aria-hidden="true" className={styles.heroArt}>
    <span className={styles.heroGlow} />

    <div className={cn(styles.layer, styles.layerLesson)}>
      <div className={cn(styles.sheet, styles.sheetLesson)}>
        <span className={styles.sheetCaption}>Литература · Иван Вазов</span>
        <span className={styles.sheetTitle}>„Под игото“</span>
        <span className={styles.highlightBar} />
        <span className={styles.ruled} />
      </div>
    </div>

    <div className={cn(styles.layer, styles.layerQuestion)}>
      <div className={cn(styles.sheet, styles.sheetQuestion)}>
        <span className={styles.sheetCaption}>Въпрос 3 от 8</span>
        <span className={styles.questionPrompt}>{demoQuestion.prompt}</span>
        <span className={styles.options}>
          {demoQuestion.options.slice(0, 3).map((option) => <span key={option.id}
            className={cn(styles.option, option.id === demoSelectedOptionId && styles.optionChosen)}>
            <span className={styles.optionDot} />
            {option.text}
            {option.id === demoSelectedOptionId ? <CircleCheck className={styles.optionCheck} /> : null}
          </span>)}
        </span>
      </div>
    </div>

    <div className={cn(styles.layer, styles.layerTimer)}>
      <div className={cn(styles.sheet, styles.sheetChip)}>
        <svg viewBox="0 0 48 48" className={styles.ring}>
          <circle cx="24" cy="24" r="20" className={styles.ringTrack} />
          <circle cx="24" cy="24" r="20" pathLength={100} strokeDasharray={`${timerPercent} 100`} className={cn(styles.ringValue, styles.ringTimer)} />
        </svg>
        <span className={styles.chipText}>
          <span className={styles.sheetCaption}>Оставащо време</span>
          <span className={styles.chipValue}>{formatRemaining(demoRemainingMs)}</span>
        </span>
      </div>
    </div>

    <div className={cn(styles.layer, styles.layerScore)}>
      <div className={cn(styles.sheet, styles.sheetChip)}>
        <svg viewBox="0 0 48 48" className={styles.ring}>
          <circle cx="24" cy="24" r="20" className={styles.ringTrack} />
          <circle cx="24" cy="24" r="20" pathLength={100} strokeDasharray={`${scorePercent} 100`} className={cn(styles.ringValue, styles.ringScore)} />
        </svg>
        <span className={styles.chipText}>
          <span className={styles.sheetCaption}>Тестови задачи</span>
          <span className={styles.chipValue}>{demoResult.earnedPoints} / {demoResult.maximumPoints} т.</span>
        </span>
      </div>
    </div>

    <svg viewBox="0 0 120 120" fill="none" className={cn(styles.layer, styles.layerQuill, "stroke-draw")}>
      <path pathLength={1} d="M100 14C68 18 44 42 34 88" />
      <path pathLength={1} d="M100 14c-4 26-22 48-50 58" />
      <path pathLength={1} d="M50 72c10-16 24-30 40-40" />
      <path pathLength={1} d="M22 100c14-6 26 6 40 0s26-6 40 0" />
    </svg>
    <span className={cn(styles.spark, styles.sparkOne)} />
    <span className={cn(styles.spark, styles.sparkTwo)} />
    <span className={cn(styles.spark, styles.sparkThree)} />
  </div>;
}
