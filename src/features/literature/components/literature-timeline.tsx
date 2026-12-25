import Link from "next/link";

import { countPhrase } from "@/features/learning/catalog-text";
import { sceneArchClass, sceneFile } from "@/features/scenes/scene-names";
import { authorLifespanLabel, groupTimelineByDecade, type TimelineWork } from "@/features/literature/timeline";

/**
 * Published works on a vertical timeline, grouped by decade (#185). The markup is an ordered list in
 * time order, so it reads the same without CSS, JavaScript or motion. The spine draws itself as the
 * reader scrolls and each entry rises in (src/app/learning-motion.css); decade labels slide in
 * (src/app/scroll-motion.css). The work's picture stands beside it, still: dozens of living ones would be too many. Years do not count up here: a
 * counter is a main-thread animation, and dozens of them made long timelines miss the frame budget. With reduced motion or without scroll-driven animation support the
 * spine is simply drawn and everything is in place.
 */
export function LiteratureTimeline({ works, withoutYear }: { works: TimelineWork[]; withoutYear: number }) {
  const decades = groupTimelineByDecade(works);
  return <div className="space-y-8">
    {decades.length === 0
      ? <p className="max-w-reading rounded-lg bg-surface-soft p-4">Все още няма произведения с посочена година. Хронологията ще се попълни, когато ги добавим.</p>
      : <div className="literature-timeline relative pl-8 md:pl-0">
        <div aria-hidden="true" className="literature-timeline-spine absolute inset-y-2 left-3 w-0.5 origin-top rounded-pill bg-rose-decorative md:left-[7.5rem]" />
        <ol aria-label="Произведения по години" className="space-y-10">
        {decades.map(({ decade, label, works: decadeWorks }) => <li key={decade} className="relative md:grid md:grid-cols-[6.5rem_minmax(0,1fr)] md:gap-8">
          <h3 className="timeline-decade-label text-display-md tabular-nums text-ink md:pt-1 md:text-right" id={`desetiletie-${decade}`}>{label}</h3>
          <ol aria-labelledby={`desetiletie-${decade}`} className="mt-3 space-y-3 md:mt-0">
            {decadeWorks.map((work) => {
              const lifespan = authorLifespanLabel(work.author);
              return <li key={work.slug} className="learning-scroll-reveal relative flex items-center gap-4 py-1">
                {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG file: there is nothing for the image optimiser to do */}
                <img src={sceneFile(work.scene)} alt="" width={300} height={430} loading="lazy" decoding="async" className={`w-16 shrink-0 object-cover md:w-20 ${sceneArchClass}`} />
                <div className="min-w-0"><p className="text-label tabular-nums text-muted"><time dateTime={String(work.year)}>{work.year}</time>{work.genre && <> · {work.genre}</>}</p>
                <Link href={`/literatura/${encodeURIComponent(work.slug)}`} className="inline-flex min-h-11 items-center font-serif text-title font-bold text-ink underline decoration-1 underline-offset-4 hover:decoration-2 [overflow-wrap:anywhere]">{work.title}</Link>
                {work.author && <p className="text-caption text-muted">
                  <Link href={`/avtori/${encodeURIComponent(work.author.slug)}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{work.author.name}</Link>
                  {lifespan && <span> ({lifespan})</span>}
                </p>}</div>
              </li>;
            })}
          </ol>
        </li>)}
        </ol>
      </div>}
    {withoutYear > 0 && <p className="max-w-reading text-caption text-muted">
      {countPhrase(withoutYear, "произведение все още няма", "произведения все още нямат")} посочена година и не {withoutYear === 1 ? "е" : "са"} на хронологията. <Link href="/literatura" className="text-primary underline underline-offset-4">Всички произведения</Link>
    </p>}
  </div>;
}
