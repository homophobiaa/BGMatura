import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { BookArt } from "./HomeSceneArt";
import styles from "./home.module.css";
import { storyStepLinks, StudyLoopStoryboard } from "./StudyLoopStoryboard";

/**
 * The homepage as a sequence: the title scene, the study-loop storyboard, and the closing call to
 * action. The markup is the finished, readable page: without JavaScript, with reduced motion, or
 * without CSS scroll-driven animations it is a plain stack of sections. `home.module.css` and
 * `storyboard.module.css` add the pinned, scroll-scrubbed version on top of it.
 * Choreography and the reasons behind it: documentation/FEATURES/home-sequence.md.
 */

function PrimaryAction() {
  return <Button asChild><Link href="/uchi">Избери какво да учиш <ArrowRight aria-hidden="true" /></Link></Button>;
}

function Scene({ className, labelledBy, children, art, after }: { className: string | undefined; labelledBy: string; children: ReactNode; art: ReactNode; after?: ReactNode }) {
  return <section aria-labelledby={labelledBy} className={cn(styles.scene, className)}>
    <div className={styles.stage}>
      <div className={styles.copy}>{children}</div>
      <div className={styles.art}>{art}</div>
    </div>
    {after}
  </section>;
}

/**
 * Pinned, the title scene fills the screen and gives no sign that there is more below. This link
 * says so and leads there; it fades out as soon as the reader scrolls. The static page needs no
 * cue, because the next section is already in view.
 */
function ScrollCue() {
  return <a href="#kak-raboti" className={styles.scrollCue}>Превърти надолу <ChevronDown aria-hidden="true" /></a>;
}

/** Position in a scene's reveal sequence: earlier items arrive first. */
const revealOrder = { 0: styles.order0, 1: styles.order1 } as const;

export function HomeSequence() {
  return <div className={styles.sequence}>
    <Scene className={styles.sceneTitle} labelledBy="home-title" art={<BookArt />} after={<ScrollCue />}>
      <p className={cn(styles.leave, "text-caption text-muted")}>Подготовка за ДЗИ по БЕЛ · 12. клас</p>
      <h1 id="home-title" className="text-display-xl">
        <span className={cn(styles.titleLine, styles.splitLeft)}>Учи с разбиране.</span>{" "}
        <span className={cn(styles.titleLine, styles.splitRight)}>Подготви се спокойно.</span>
      </h1>
      <p className={cn(styles.leave, "max-w-reading text-body-lg")}>BG Matura събира литература, български език и упражнения на едно място. Започни безплатно, без регистрация.</p>
      <div className={styles.leave}><PrimaryAction /></div>
      <nav aria-labelledby="preparation-choices" className={cn(styles.leave, "space-y-2")}>
        <h2 id="preparation-choices" className="font-sans text-label text-ink">Твоята подготовка, стъпка по стъпка</h2>
        <ul className={styles.sceneLinks}>
          {storyStepLinks.map(({ href, label }) => <li key={href}><a className={styles.link} href={href}>{label}</a></li>)}
        </ul>
      </nav>
    </Scene>

    <StudyLoopStoryboard />

    <Scene className={styles.sceneStart} labelledBy="start-title" art={null}>
      <h2 id="start-title" className={cn(styles.reveal, revealOrder[0], styles.underlined, "text-display-lg")}>Започни безплатно, без регистрация.</h2>
      <div className={cn(styles.reveal, revealOrder[1])}><PrimaryAction /></div>
    </Scene>
  </div>;
}
