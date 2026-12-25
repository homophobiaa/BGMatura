import Link from "next/link";

import { Button } from "@/components/ui/button";
import { SceneHead } from "@/features/learning/components/scene-head";
import { brandName } from "@/lib/brand";

const principles = [
  {
    title: "Учене без регистрация",
    text: "Уроците, тестовете и пробните матури са отворени за всеки. Можеш да влезеш с профил по желание, само за да пазиш резултатите си на различни устройства.",
  },
  {
    title: "Точност преди обем",
    text: "Предпочитаме по-малко въпроси с ясни обяснения пред хиляди ненадеждни. Сегашните материали са работни версии и още не са проверени от учител, затова сверявай важното с учебника си.",
  },
  {
    title: "Обяснение, не само оценка",
    text: "След всеки отговор в тестовете виждаш дали е верен и защо. Целта е да разбереш грешката, а не само да видиш точките.",
  },
  {
    title: "Честна самооценка",
    text: "Есетата и разширените отговори не получават автоматична оценка. Показваме ги до насоките за самооценка, за да прецениш сам написаното.",
  },
] as const;

/**
 * The about page (/za-proekta): what BG Matura is, the principles it keeps, and how it treats a student's data.
 * Every statement here follows .claude/PROJECT_DIRECTION.md; change them together.
 */
export function AboutProject() {
  return <article className="study-page space-y-12 md:space-y-16">
    <SceneHead scene="theme-trudat-i-tvorchestvoto" title={`За ${brandName}`} breadcrumbs={null}>
      <p className="mt-2">Безплатна подготовка за ДЗИ по български език и литература в 12. клас.</p>
    </SceneHead>

    <section aria-labelledby="about-principles" className="space-y-6">
      <h2 id="about-principles" className="text-display-lg">Какво спазваме</h2>
      <ul className="grid gap-x-16 gap-y-8 md:grid-cols-2">
        {principles.map(({ title, text }) => <li key={title} className="border-t-2 border-ink pt-4">
          <h3 className="font-serif text-title">{title}</h3>
          <p className="mt-2 max-w-reading">{text}</p>
        </li>)}
      </ul>
    </section>

    <section aria-labelledby="about-privacy" className="max-w-reading space-y-3">
      <h2 id="about-privacy" className="text-display-lg">Твоите данни</h2>
      <p>
        Не ти трябва профил, за да учиш. Ако влезеш, пазим само името и имейла ти, за да виждаш
        резултатите си, и можеш да изтриеш профила и данните си по всяко време.
      </p>
      <p><Link href="/poveritelnost" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Как пазим данните ти</Link></p>
    </section>

    <footer className="max-w-reading space-y-5">
      <p>{brandName} е независим учебен проект и не е официална платформа на МОН.</p>
      <Button asChild><Link href="/uchi">Започни да учиш</Link></Button>
    </footer>
  </article>;
}
