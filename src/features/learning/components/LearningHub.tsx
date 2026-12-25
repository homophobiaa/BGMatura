import Link from "next/link";
import type { ReactNode } from "react";

import type { SceneName } from "@/features/scenes/scene-names";

import { SceneCard, sceneGridClass } from "./learning-card";
import { SceneHead } from "./scene-head";

export interface LearningHubProps {
  /** A few published works, already projected for public display. */
  readonly works: readonly { readonly slug: string; readonly title: string; readonly author: string | null; readonly scene: SceneName }[];
  /** A few published language lessons. */
  readonly lessons: readonly { readonly slug: string; readonly title: string }[];
}

const wayOnClass = "inline-flex min-h-11 items-center text-primary underline underline-offset-4";

/** One half of the subject, or what follows: the heading leads to everything in it. */
function Area({ id, title, href, children }: { id: string; title: string; href: string; children: ReactNode }) {
  return <section aria-labelledby={id} className="space-y-5">
    <h2 id={id} className="text-display-lg"><Link href={href} className="decoration-2 underline-offset-4 hover:underline">{title}</Link></h2>
    {children}
  </section>;
}

/** The way into studying (/uchi): literature as pictures, the language as lines of a notebook, and then practice. */
export function LearningHub({ works, lessons }: LearningHubProps) {
  return <div className="study-page space-y-12 md:space-y-16">
    <SceneHead scene="theme-rodnoto-i-chuzhdoto" title="Учи" breadcrumbs={null}>
      <p className="mt-2">Избери откъде да започнеш. Не ти трябва регистрация.</p>
    </SceneHead>

    <Area id="uchi-literatura" title="Литература" href="/literatura">
      {works.length > 0
        ? <ul className={sceneGridClass}>{works.map(({ slug, title, author, scene }) => <li key={slug} className="min-w-0">
          <SceneCard kind="work" slug={slug} href={`/literatura/${encodeURIComponent(slug)}`} title={title} titleLevel="h3" scene={scene} detail={author ?? undefined} />
        </li>)}</ul>
        : <p>Подготвяме проверени материали по литература.</p>}
      <p className="flex flex-wrap gap-x-6">
        <Link href="/literatura" className={wayOnClass}>Всички произведения</Link>
        <Link href="/avtori" className={wayOnClass}>Всички автори</Link>
        <Link href="/avtori?izgled=hronologiya" className={wayOnClass}>Хронология</Link>
      </p>
    </Area>

    <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
      <Area id="uchi-ezik" title="Български език" href="/balgarski-ezik">
        {lessons.length > 0
          ? <ul className="notebook-sheet">{lessons.map(({ slug, title }) => <li key={slug} className="topic-lesson">
            <Link href={`/balgarski-ezik/${encodeURIComponent(slug)}`} prefetch={true}>{title}</Link>
          </li>)}</ul>
          : <p>Подготвяме проверени уроци по български език.</p>}
        <p><Link href="/balgarski-ezik" className={wayOnClass}>Всички теми</Link></p>
      </Area>

      <Area id="uchi-proveri" title="Провери се" href="/testove">
        <ul className="border-b border-hairline [&>li]:border-t [&>li]:border-hairline [&>li]:py-4">
          <li><Link href="/testove" className={`${wayOnClass} font-serif text-title`}>Тестове по теми</Link><p>Въпроси с обяснение след всеки отговор.</p></li>
          <li><Link href="/matura" className={`${wayOnClass} font-serif text-title`}>Пробна матура</Link><p>Цял вариант с време, както на изпита.</p></li>
        </ul>
      </Area>
    </div>
  </div>;
}
