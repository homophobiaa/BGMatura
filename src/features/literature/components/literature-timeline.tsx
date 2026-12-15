import Link from "next/link";

import { CountUp } from "@/components/count-up";
import { countPhrase } from "@/features/learning/catalog-text";
import { authorLifespanLabel, groupTimelineByDecade, type TimelineWork } from "@/features/literature/timeline";

/**
 * Published works on a vertical timeline, grouped by decade (#185). The markup is an ordered list in
 * time order, so it reads the same without CSS, JavaScript or motion. The spine draws itself as the
 * reader scrolls and each entry rises in (src/app/learning-motion.css); decade labels slide in, each
 * entry's dot springs onto the spine, and its year counts up from the start of the decade
 * (src/app/scroll-motion.css). With reduced motion or without scroll-driven animation support the
 * spine is simply drawn and everything is in place.
 */
export function LiteratureTimeline({ works, withoutYear }: { works: TimelineWork[]; withoutYear: number }) {
  const decades = groupTimelineByDecade(works);
  return <div className="space-y-8">
    {decades.length === 0
      ? <p className="max-w-reading rounded-lg bg-surface-soft p-4">Все още няма произведения с проверена година. Хронологията ще се попълни, когато редакторите ги добавят.</p>
      : <div className="literature-timeline relative pl-8 md:pl-0">
        <div aria-hidden="true" className="literature-timeline-spine absolute inset-y-2 left-3 w-0.5 origin-top rounded-pill bg-coral-decorative md:left-[7.5rem]" />
        <ol aria-label="Произведения по години" className="space-y-10">
        {decades.map(({ decade, label, works: decadeWorks }) => <li key={decade} className="relative md:grid md:grid-cols-[6.5rem_minmax(0,1fr)] md:gap-8">
          <h3 className="timeline-decade-label text-display-md tabular-nums text-ink md:pt-1 md:text-right" id={`desetiletie-${decade}`}>{label}</h3>
          <ol aria-labelledby={`desetiletie-${decade}`} className="mt-3 space-y-3 md:mt-0">
            {decadeWorks.map((work) => {
              const lifespan = authorLifespanLabel(work.author);
              return <li key={work.slug} className="timeline-entry learning-scroll-reveal relative rounded-lg border border-hairline bg-canvas p-4 before:absolute before:top-6 before:-left-[1.6rem] before:size-3 before:rounded-full before:bg-coral-decorative before:ring-4 before:ring-canvas md:before:-left-[1.15rem]">
                <p className="text-label tabular-nums text-muted"><time dateTime={String(work.year)}><CountUp value={work.year} from={decade} trigger="scroll" /></time>{work.genre && <> · {work.genre}</>}</p>
                <Link href={`/literatura/${encodeURIComponent(work.slug)}`} className="inline-flex min-h-11 items-center font-serif text-title text-primary underline underline-offset-4 [overflow-wrap:anywhere]">{work.title}</Link>
                {work.author && <p className="text-caption text-muted">
                  <Link href={`/avtori/${encodeURIComponent(work.author.slug)}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{work.author.name}</Link>
                  {lifespan && <span> ({lifespan})</span>}
                </p>}
              </li>;
            })}
          </ol>
        </li>)}
        </ol>
      </div>}
    {withoutYear > 0 && <p className="max-w-reading text-caption text-muted">
      {countPhrase(withoutYear, "произведение все още няма", "произведения все още нямат")} проверена година и не {withoutYear === 1 ? "е" : "са"} на хронологията. <Link href="/literatura" className="text-primary underline underline-offset-4">Всички произведения</Link>
    </p>}
  </div>;
}
