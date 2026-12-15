import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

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
}

function StudyArea({ id, href, title, text, allLabel, secondary, emptyText, entries, glyphClass }: AreaProps) {
  return <section aria-labelledby={id} className={styles.area}>
    <span aria-hidden="true" className={cn(styles.glyph, glyphClass)} />
    <h2 id={id} className="text-display-lg"><Link href={href} className={styles.areaLink}>{title}</Link></h2>
    <p className="max-w-reading text-body-lg">{text}</p>
    {entries.length > 0
      ? <div className={styles.entries}>
        <h3 className="font-sans text-label text-muted">Започни с</h3>
        <ul>
          {entries.map((entry) => <li key={entry.href}>
            <Link href={entry.href} className={styles.entry}>
              <span className="text-body text-ink">{entry.title}</span>
              {entry.detail ? <span className="text-caption text-muted">{entry.detail}</span> : null}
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
  { title: "Прочети", text: "Започни с урок по литература или български език.", href: null, linkLabel: null },
  { title: "Провери се", text: "Реши въпроси по темата и виж обяснение към всеки отговор.", href: "/testove", linkLabel: "Към тестовете" },
  { title: "Опитай с време", text: "Когато се чувстваш готов, реши пробна матура и прегледай отговорите.", href: "/matura", linkLabel: "Към пробната матура" },
] as const;

export function LearningHub({ works, lessons }: LearningHubProps) {
  return <div className={styles.hub}>
    <header className={styles.header}>
      <h1 className="text-display-xl">Учи</h1>
      <p className="max-w-reading text-body-lg">Избери област за преговор. Материалите са достъпни без регистрация.</p>
    </header>

    <div className={styles.areas}>
      <StudyArea id="uchi-literatura" href="/literatura" title="Литература" glyphClass={styles.glyphLiterature}
        text="Автори и произведения с теми, герои и насоки за прочит."
        allLabel="Всички произведения" secondary={{ href: "/avtori", label: "Всички автори" }} emptyText="Подготвяме проверени материали по литература."
        entries={works} />
      <StudyArea id="uchi-ezik" href="/balgarski-ezik" title="Български език" glyphClass={styles.glyphLanguage}
        text="Правила, обяснения и примери, подредени по теми."
        allLabel="Всички теми" emptyText="Подготвяме проверени уроци по български език."
        entries={lessons} />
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
          <span aria-hidden="true" className={styles.pathNumber}>{index + 1}</span>
          <h3 className="text-title">{step.title}</h3>
          <p>{step.text}</p>
          {step.href ? <Link href={step.href} className={styles.stepLink}>{step.linkLabel}</Link> : null}
        </li>)}
      </ol>
      </div>
    </section>
  </div>;
}
