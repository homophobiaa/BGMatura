import { ArrowRight, BookOpen, CircleCheck, ClipboardCheck, ListChecks, SpellCheck, Timer } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { brandName } from "@/lib/brand";
import { cn } from "@/lib/utils";

import { HomeFeatures } from "./HomeFeatures";
import { HomeHeroArt } from "./HomeHeroArt";
import styles from "./home.module.css";

/**
 * The homepage (issue #230): hero, the four ways in, the features with live previews, how the study
 * loop works, and a closing call to action. A showcase page (DESIGN.md 10.1). The markup is the
 * finished page; `home.module.css` adds the entrances and scroll-driven reveals on top of it, and
 * without JavaScript, without support, or with reduced motion the student gets the same content.
 * Notes and choreography: documentation/FEATURES/home-page.md.
 */

const promises = ["Безплатно", "Без регистрация", "Обяснения към отговорите"] as const;

const startingPoints = [
  { href: "/literatura", title: "Литература", text: "Автори, произведения, теми и насоки за прочит.", Icon: BookOpen },
  { href: "/balgarski-ezik", title: "Български език", text: "Правила с обяснения и примери, подредени по теми.", Icon: SpellCheck },
  { href: "/testove", title: "Тестове", text: "Въпроси по теми с обяснение към всеки отговор.", Icon: ListChecks },
  { href: "/matura", title: "Пробна матура", text: "Цял вариант с часовник и преглед след предаване.", Icon: Timer },
] as const;

const loop = [
  { title: "Прочети урока", text: "Започни с автора и творбата или с правилото и примерите.", href: "/uchi", linkLabel: "Към уроците", Icon: BookOpen },
  { title: "Упражнявай по теми", text: "Отговаряй на въпроси и виж веднага дали си прав и защо.", href: "/testove", linkLabel: "Към тестовете", Icon: ListChecks },
  { title: "Реши пробна матура", text: "Цял вариант с часовник. Отговорите се запазват автоматично.", href: "/matura", linkLabel: "Към пробната матура", Icon: Timer },
  { title: "Прегледай резултата", text: "Тестовите задачи се проверяват веднага, а писмените сравняваш с насоки.", href: null, linkLabel: null, Icon: ClipboardCheck },
] as const;

function HomeHero() {
  return <section aria-labelledby="home-title" className={styles.hero}>
    <div className={styles.heroCopy}>
      <p className={styles.heroEyebrow}><span aria-hidden="true" className={styles.eyebrowDot} />Подготовка за ДЗИ по БЕЛ · 12. клас</p>
      <h1 id="home-title" className={styles.heroTitle}>
        <span className={styles.titleLine}>Учи с разбиране.</span>{" "}
        <span className={cn(styles.titleLine, styles.titleAccent)}>
          Подготви се спокойно.
          <svg aria-hidden="true" viewBox="0 0 300 16" preserveAspectRatio="none" fill="none" className={cn(styles.swash, "stroke-draw")}>
            <path pathLength={1} d="M4 11C64 4 150 2 296 8" />
          </svg>
        </span>
      </h1>
      <p className="max-w-reading text-body-lg">{brandName} събира литература, български език и упражнения на едно място. Започни безплатно, без регистрация.</p>
      <div className={styles.heroActions}>
        <Button asChild><Link href="/uchi">Избери какво да учиш <ArrowRight aria-hidden="true" /></Link></Button>
        <Button asChild variant="secondary"><Link href="/matura">Реши пробна матура</Link></Button>
      </div>
      <ul aria-label="Какво получаваш" className={styles.promises}>
        {promises.map((promise) => <li key={promise}><CircleCheck aria-hidden="true" className="size-5 text-primary" />{promise}</li>)}
      </ul>
    </div>
    <HomeHeroArt />
  </section>;
}

function StartingPoints() {
  return <section aria-labelledby="start-points-title" className={styles.startPoints}>
    <h2 id="start-points-title" className="font-sans text-label text-muted">Откъде да започнеш</h2>
    <ul className={cn("enter-stagger", styles.startGrid)}>
      {startingPoints.map(({ href, title, text, Icon }) => <li key={href} className={styles.startItem}>
        <Link href={href} className={cn("card-lift", styles.startCard)}>
          <span aria-hidden="true" className="icon-badge"><Icon /></span>
          <span className="grid min-w-0 flex-1 gap-1">
            <span className="font-serif text-title text-ink">{title}</span>
            <span className="text-caption text-muted">{text}</span>
          </span>
          <ArrowRight aria-hidden="true" className="card-arrow mt-1 size-5 shrink-0 text-primary" />
        </Link>
      </li>)}
    </ul>
  </section>;
}

function StudyLoop() {
  return <section id="kak-raboti" aria-labelledby="loop-title" className={styles.loop}>
    <header className={styles.sectionHeader}>
      <p className={styles.eyebrow}>Как работи</p>
      <h2 id="loop-title" className="text-display-lg">Четири стъпки до спокойна матура</h2>
    </header>
    <div className={styles.loopTrack}>
      <span aria-hidden="true" className={styles.loopLine} />
      <ol className={styles.loopSteps}>
        {loop.map(({ title, text, href, linkLabel, Icon }, index) => <li key={title} className={styles.loopStep}>
          <span aria-hidden="true" className={styles.loopIcon}><Icon /></span>
          <p className="text-label text-primary">Стъпка {index + 1}</p>
          <h3 className="text-title">{title}</h3>
          <p>{text}</p>
          {href ? <Link href={href} className={styles.featureLink}>{linkLabel} <ArrowRight aria-hidden="true" className="size-4" /></Link> : null}
        </li>)}
      </ol>
    </div>
  </section>;
}

function ClosingInvitation() {
  return <section aria-labelledby="start-title" className={styles.cta}>
    <span aria-hidden="true" className={styles.ctaGlyph} />
    <svg aria-hidden="true" viewBox="0 0 400 400" fill="none" className={styles.ctaRings}>
      <circle cx="200" cy="200" r="80" />
      <circle cx="200" cy="200" r="130" />
      <circle cx="200" cy="200" r="180" />
    </svg>
    <div className={styles.ctaCopy}>
      <h2 id="start-title" className="text-display-lg">Започни безплатно, без регистрация.</h2>
      <p className="max-w-reading text-body-lg">Уроците, тестовете и пробните матури са отворени за всеки. Профил ти трябва само ако искаш да пазиш историята на резултатите си.</p>
      <div className={styles.heroActions}>
        <Link href="/uchi" className={styles.ctaPrimary}>Избери какво да учиш <ArrowRight aria-hidden="true" className="size-5" /></Link>
        <Link href="/matura" className={styles.ctaSecondary}>Реши пробна матура</Link>
      </div>
    </div>
  </section>;
}

export function HomePage() {
  return <div className={styles.page}>
    <HomeHero />
    <StartingPoints />
    <HomeFeatures />
    <StudyLoop />
    <ClosingInvitation />
  </div>;
}
