import { ArrowRight, BookOpen, ClipboardCheck, ListChecks, SpellCheck, Timer, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { PageHero } from "@/components/page-hero";
import { cn } from "@/lib/utils";

import { countFact } from "../catalog-text";

import styles from "./learning-hub.module.css";

/**
 * The learning hub (/uchi): the two ways into studying, each with a few published entries to start
 * from, and how studying leads into practice and the mock exam. A showcase page (DESIGN.md 10.1):
 * the markup is the finished page and `learning-hub.module.css` adds scroll-driven motion on top.
 */

export interface HubEntry {
  readonly href: string;
  readonly title: string;
  readonly detail: string | null;
}

export interface LearningHubProps {
  /** A few published works, already projected for public display. */
  readonly works: readonly HubEntry[];
  /** A few published language lessons. */
  readonly lessons: readonly HubEntry[];
  /** How many works and lessons are published in total, for the hero. */
  readonly totals: { readonly works: number; readonly lessons: number };
}

interface AreaProps {
  readonly id: string;
  readonly href: string;
  readonly title: string;
  readonly text: string;
  readonly allLabel: string;
  /** Another way into the same area, for example the authors index. */
  readonly secondary?: { readonly href: string; readonly label: string };
  readonly emptyText: string;
  readonly entries: readonly HubEntry[];
  readonly glyphClass: string | undefined;
  readonly Icon: LucideIcon;
}

function StudyArea({ id, href, title, text, allLabel, secondary, emptyText, entries, glyphClass, Icon }: AreaProps) {
  return <section aria-labelledby={id} className={styles.area}>
    <span aria-hidden="true" className={cn(styles.glyph, glyphClass)} />
    <span aria-hidden="true" className="icon-badge size-14 [&_svg]:size-7"><Icon /></span>
    <h2 id={id} className="text-display-lg"><Link href={href} className={styles.areaLink}>{title}</Link></h2>
    <p className="max-w-reading text-body-lg">{text}</p>
    {entries.length > 0
      ? <div className={styles.entries}>
        <h3 className="font-sans text-label text-muted">Започни с</h3>
        <ul>
          {entries.map((entry, index) => <li key={entry.href}>
            <Link href={entry.href} className={styles.entry}>
              <span aria-hidden="true" className={styles.entryNumber}>{String(index + 1).padStart(2, "0")}</span>
              <span className={styles.entryText}>
                <span className="text-body text-ink">{entry.title}</span>
                {entry.detail ? <span className="text-caption text-muted">{entry.detail}</span> : null}
              </span>
              <ArrowRight aria-hidden="true" className={styles.entryArrow} />
            </Link>
          </li>)}
        </ul>
      </div>
      : <p className="text-caption text-muted">{emptyText}</p>}
    <p className={styles.areaLinks}>
      <Link href={href} className={styles.allLink}>{allLabel} <ArrowRight aria-hidden="true" /></Link>
      {secondary ? <Link href={secondary.href} className={styles.allLink}>{secondary.label} <ArrowRight aria-hidden="true" /></Link> : null}
    </p>
  </section>;
}

const path = [
  { title: "Прочети", text: "Започни с урок по литература или български език.", href: null, linkLabel: null, Icon: BookOpen },
  { title: "Провери се", text: "Реши въпроси по темата и виж обяснение към всеки отговор.", href: "/testove", linkLabel: "Към тестовете", Icon: ListChecks },
  { title: "Опитай с време", text: "Когато се чувстваш готов, реши пробна матура и прегледай отговорите.", href: "/matura", linkLabel: "Към пробната матура", Icon: Timer },
] as const;

export function LearningHub({ works, lessons, totals }: LearningHubProps) {
  const facts = [
    ...(totals.works > 0 ? [countFact(totals.works, "произведение", "произведения")] : []),
    ...(totals.lessons > 0 ? [countFact(totals.lessons, "урок по език", "урока по език")] : []),
  ];
  return <div className={styles.hub}>
    <PageHero eyebrow="Литература и български език" title="Учи" illustration="pages" quickIllustration={false}
      lede={<p>Избери област за преговор. Материалите са достъпни без регистрация.</p>} facts={facts}
      actions={<Link href="/testove" className={styles.allLink}><ClipboardCheck aria-hidden="true" />Провери се с тест</Link>} />

    <div className={styles.areas}>
      <StudyArea id="uchi-literatura" href="/literatura" title="Литература" glyphClass={styles.glyphLiterature}
        text="Автори и произведения с теми, герои и насоки за прочит."
        allLabel="Всички произведения" secondary={{ href: "/avtori", label: "Всички автори" }} emptyText="Подготвяме проверени материали по литература."
        entries={works} Icon={BookOpen} />
      <StudyArea id="uchi-ezik" href="/balgarski-ezik" title="Български език" glyphClass={styles.glyphLanguage}
        text="Правила, обяснения и примери, подредени по теми."
        allLabel="Всички теми" emptyText="Подготвяме проверени уроци по български език."
        entries={lessons} Icon={SpellCheck} />
    </div>

    <section aria-labelledby="uchi-path" className={styles.path}>
      <div className={styles.pathHeader}>
        <h2 id="uchi-path" className="text-display-md">След урока</h2>
        <Link href="/#kak-raboti" className={styles.allLink}>Виж как работи <ArrowRight aria-hidden="true" /></Link>
      </div>
      <div className={styles.pathTrack}>
      <span aria-hidden="true" className={styles.pathLine} />
      <ol className={styles.pathSteps}>
        {path.map((step, index) => <li key={step.title} className={styles.pathStep}>
          <span aria-hidden="true" className={styles.pathNumber}><step.Icon /></span>
          <p className="text-label text-primary">Стъпка {index + 1}</p>
          <h3 className="text-title">{step.title}</h3>
          <p>{step.text}</p>
          {step.href ? <Link href={step.href} className={styles.stepLink}>{step.linkLabel}</Link> : null}
        </li>)}
      </ol>
      </div>
    </section>
  </div>;
}
