import { ArrowRight, BookOpen, ListChecks, SpellCheck, Timer } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { brandName } from "@/lib/brand";
import { cn } from "@/lib/utils";

import styles from "./about.module.css";

/**
 * The about page (/за-проекта): what BG Matura is, the principles it keeps, what a student finds
 * in it, and how it treats their data. A showcase page (DESIGN.md 10.1): the markup is the finished,
 * readable page and `about.module.css` adds scroll-driven reveals on top of it.
 * Every statement here follows .claude/PROJECT_DIRECTION.md; change them together.
 */

const principles = [
  {
    id: "bez-registraciya",
    title: "Учене без регистрация",
    text: "Уроците, тестовете и пробните матури са отворени за всеки. Можеш да влезеш с профил по желание, само за да пазиш резултатите си на различни устройства.",
  },
  {
    id: "tochnost",
    title: "Точност преди обем",
    text: "Предпочитаме по-малко въпроси с ясни обяснения пред хиляди ненадеждни. Сегашните материали са работни версии и още не са проверени от учител, затова сверявай важното с учебника си.",
  },
  {
    id: "obyasnenie",
    title: "Обяснение, не само оценка",
    text: "След всеки отговор в тестовете виждаш дали е верен и защо. Целта е да разбереш грешката, а не само да видиш точките.",
  },
  {
    id: "chestna-samoocenka",
    title: "Честна самооценка",
    text: "Есетата и разширените отговори не получават автоматична оценка. Показваме ги до насоките за самооценка, за да прецениш сам написаното.",
  },
] as const;

const sections = [
  { href: "/literatura", title: "Литература", text: "Автори и произведения с насоки за прочит.", Icon: BookOpen },
  { href: "/balgarski-ezik", title: "Български език", text: "Правила, обяснения и примери по теми.", Icon: SpellCheck },
  { href: "/testove", title: "Тестове", text: "Въпроси по теми с проверка и обяснение.", Icon: ListChecks },
  { href: "/matura", title: "Пробна матура", text: "Решаване с време и преглед на отговорите.", Icon: Timer },
] as const;

/** Each principle's own timeline class, so the index beside them can follow it. */
const principleClasses = [styles.principle1, styles.principle2, styles.principle3, styles.principle4];
const indexClasses = [styles.index1, styles.index2, styles.index3, styles.index4];

export function AboutProject() {
  return <article className={styles.page}>
    <header className={styles.hero}>
      <div aria-hidden="true" className={styles.heroArt}><span className={styles.heroSheet} /><span className={styles.heroSheet} /><span className={styles.heroGlyph} /></div>
      <p className="text-caption text-muted">За проекта</p>
      <h1 className="text-display-xl">За {brandName}</h1>
      <p className={cn(styles.lead, "font-serif text-display-md text-ink")}>
        Безплатен проект за подготовка за ДЗИ по български език и литература в 12. клас.
      </p>
      <p className="max-w-reading text-body-lg">
        {brandName} събира на едно място ученето, упражненията, пробната матура и разбираемата обратна
        връзка. Платформата се разработва постепенно.
      </p>
    </header>

    <section aria-labelledby="about-principles" className={styles.principles}>
      <div className={styles.principlesAside}>
        <h2 id="about-principles" className="text-display-md">Какво спазваме</h2>
        <nav aria-label="Принципи" className={styles.index}>
          <ol>
            {principles.map((principle, position) => <li key={principle.id}>
              <a href={`#${principle.id}`} className={cn(styles.indexLink, indexClasses[position])}>{principle.title}</a>
            </li>)}
          </ol>
        </nav>
      </div>
      <ol className={styles.principleList}>
        {principles.map((principle, position) => <li key={principle.id} id={principle.id} className={cn(styles.principle, principleClasses[position])}>
          <span aria-hidden="true" className={styles.numeral}>{position + 1}</span>
          <h3 className="text-display-md">{principle.title}</h3>
          <p className="max-w-reading text-body-lg">{principle.text}</p>
        </li>)}
      </ol>
    </section>

    <section aria-labelledby="about-sections" className={styles.block}>
      <h2 id="about-sections" className="text-display-md">Какво ще намериш</h2>
      <ul className={styles.sectionGrid}>
        {sections.map((section) => <li key={section.href} className={styles.sectionCard}>
          <span aria-hidden="true" className="icon-badge"><section.Icon /></span>
          <h3 className="text-title"><Link href={section.href} className={styles.link}>{section.title}</Link></h3>
          <p>{section.text}</p>
        </li>)}
      </ul>
    </section>

    <section aria-labelledby="about-privacy" className={cn(styles.block, styles.privacy)}>
      <h2 id="about-privacy" className="text-display-md">Твоите данни</h2>
      <p className="max-w-reading text-body-lg">
        Не ти трябва профил, за да учиш. Ако влезеш, пазим само името и имейла ти, за да виждаш
        резултатите си, и можеш да изтриеш профила и данните си по всяко време.
      </p>
      <p><Link href="/poveritelnost" className={styles.link}>Как пазим данните ти</Link></p>
    </section>

    <footer className={cn(styles.block, styles.closing)}>
      <p className="max-w-reading text-body-lg">{brandName} е независим учебен проект и не е официална платформа на МОН.</p>
      <Button asChild><Link href="/uchi">Започни да учиш <ArrowRight aria-hidden="true" /></Link></Button>
    </footer>
  </article>;
}
