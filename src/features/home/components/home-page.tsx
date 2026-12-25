import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { AmbientMotionToggle } from "@/components/ambient-motion-toggle";
import { Button } from "@/components/ui/button";
import { SceneCard, sceneGridClass } from "@/features/learning/components/learning-card";
import { PenSign } from "@/features/questions/components/pen-sign";
import type { MultipleChoiceQuestion } from "@/features/questions/types";
import { WorkScene } from "@/features/scenes/components/work-scene";
import type { SceneName } from "@/features/scenes/scene-names";

import { TrialQuestion } from "./trial-question";

const examFacts = ["Цял вариант с таймер", "Отговорите се пазят, докато решаваш", "Обяснения след предаване", "Критерии за писмените задачи"] as const;

export interface HomePageProps {
  /** A few published works to begin with. */
  readonly works: readonly { slug: string; title: string; author: string | null; scene: SceneName }[];
  /** A real published question without its answer, or null when there is none to show. */
  readonly question: MultipleChoiceQuestion | null;
}

/**
 * The home page (#296): a landscape with the one sentence that says what the site is, works to enter, a real
 * question to answer on the spot, and the mock exam. Each thing is said once. Styles: src/app/home.css.
 */
export function HomePage({ works, question }: HomePageProps) {
  return <div className="home-page">
    <section aria-labelledby="home-title" className="home-hero full-bleed">
      {/* The phone's picture is composed differently; the hidden one is never loaded. */}
      <WorkScene name="wide-home" className="home-landscape absolute inset-0 max-sm:hidden" />
      <WorkScene name="wide-home-phone" className="home-landscape absolute inset-0 sm:hidden" />
      <div className="page-frame home-hero-words">
        <h1 id="home-title">Влез в света на творбите</h1>
        <p>Литература, български език и пробна матура. Безплатно и без регистрация.</p>
        <Button asChild><Link href="/uchi">Избери какво да учиш</Link></Button>
      </div>
      <div className="home-pause"><AmbientMotionToggle /></div>
    </section>

    {works.length > 0 && <section aria-labelledby="home-works" className="home-works full-bleed bg-deep">
      <div className="page-frame">
        <h2 id="home-works">Всяка творба има свое място</h2>
        <ul className={sceneGridClass}>{works.map((work) => <li key={work.slug} className="min-w-0">
          <SceneCard kind="work" slug={work.slug} href={`/literatura/${encodeURIComponent(work.slug)}`} title={work.title} titleLevel="h3" scene={work.scene} detail={work.author ?? undefined} />
        </li>)}</ul>
        <Link href="/literatura" className="home-all-works">Всички произведения<ArrowRight aria-hidden="true" className="size-5" /></Link>
      </div>
    </section>}

    {question && <section aria-labelledby="home-question" className="home-question">
      <div>
        <h2 id="home-question">Опитай един въпрос</h2>
        <p>Избери отговор и веднага ще видиш верния, заедно с обяснение.</p>
      </div>
      <TrialQuestion question={question} />
    </section>}

    <section aria-labelledby="home-exam" className="home-exam">
      <div>
        <h2 id="home-exam">Пробна матура <span className="home-marked">като истинската</span></h2>
        <p>Решаваш за време, предаваш и веднага виждаш обяснения към отговорите. Писмените задачи преглеждаш сам по критерии.</p>
        <Button asChild><Link href="/matura">Реши пробна матура</Link></Button>
      </div>
      <ul>{examFacts.map((fact) => <li key={fact}><PenSign right className="size-8 text-success" />{fact}</li>)}</ul>
    </section>
  </div>;
}
