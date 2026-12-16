"use client";

import { useEffect, useRef, useState } from "react";

import type { ContentChapter } from "@/components/learning-content";

/** How far down the viewport a chapter heading must pass before it counts as the current one. */
const currentChapterLine = 0.3;

/**
 * Reading progress for a lesson or work page (#186): a table of contents whose links jump to
 * each chapter and mark the one being read, and a thin bar at the top of the viewport that fills
 * as the article scrolls by, with a tick for each chapter.
 *
 * The bar is a CSS scroll-driven animation on the article's view timeline (see
 * src/app/learning-motion.css), so it follows native scrolling and costs no script per frame;
 * without support or with reduced motion it is not shown. The table of contents comes first in
 * the reading order and works without JavaScript; the script only adds the current-chapter mark
 * and positions the ticks. On wide screens one coral marker on the contents' rule slides to the
 * current chapter (`.reading-contents-marker`, src/app/micro-interactions.css).
 */
export function ReadingProgress({ articleId, chapters }: { articleId: string; chapters: ContentChapter[] }) {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [tickPositions, setTickPositions] = useState<number[]>([]);
  const frame = useRef(0);
  const contentsList = useRef<HTMLOListElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  // The marker moves by transform only: down to the current link, stretched to its height.
  useEffect(() => {
    const list = contentsList.current;
    const bar = marker.current;
    if (!list || !bar) return;
    const current = [...list.querySelectorAll("a")].find((link) => link.getAttribute("href") === `#${currentId ?? ""}`);
    if (!current) { bar.removeAttribute("data-visible"); return; }
    bar.style.transform = `translateY(${current.offsetTop}px) scaleY(${current.offsetHeight})`;
    bar.setAttribute("data-visible", "");
    // Remeasured when the ticks are, which follows any change of the article's size.
  }, [currentId, tickPositions]);

  useEffect(() => {
    const article = document.getElementById(articleId);
    if (!article) return;
    const headings = chapters.flatMap((chapter) => document.getElementById(chapter.id) ?? []);

    function updateCurrentChapter() {
      frame.current = 0;
      const line = window.innerHeight * currentChapterLine;
      const passed = headings.filter((heading) => heading.getBoundingClientRect().top <= line);
      setCurrentId(passed.at(-1)?.id ?? null);
    }

    // A chapter's tick sits where the bar will be when that chapter's heading reaches the top.
    const measureTicks = () => {
      const articleTop = article.getBoundingClientRect().top + window.scrollY;
      const scrollable = article.offsetHeight - window.innerHeight;
      if (scrollable <= 0) { setTickPositions([]); return; }
      setTickPositions(headings.map((heading) => {
        const headingTop = heading.getBoundingClientRect().top + window.scrollY;
        return Math.min(Math.max((headingTop - articleTop) / scrollable, 0), 1);
      }));
    };

    function onScroll() {
      if (frame.current === 0) frame.current = window.requestAnimationFrame(updateCurrentChapter);
    }

    updateCurrentChapter();
    measureTicks();
    const resizeObserver = new ResizeObserver(measureTicks);
    resizeObserver.observe(article);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measureTicks);
    return () => {
      window.cancelAnimationFrame(frame.current);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measureTicks);
    };
  }, [articleId, chapters]);

  return <>
    <div aria-hidden="true" className="reading-progress-bar">
      <div className="reading-progress-fill" />
      {tickPositions.map((position, index) => <span key={chapters[index]?.id ?? index} className="reading-progress-tick" style={{ left: `${position * 100}%` }} />)}
    </div>
    {chapters.length > 1 && <nav aria-label="Съдържание" className="rounded-lg bg-surface-soft p-4 lg:sticky lg:top-[calc(var(--site-header-height)+2rem)] lg:self-start lg:bg-transparent lg:p-0">
      <p className="mb-2 text-label text-muted">Съдържание</p>
      <ol ref={contentsList} className="flex flex-wrap gap-x-5 lg:relative lg:block lg:space-y-1 lg:border-l-2 lg:border-hairline">
        <span ref={marker} aria-hidden="true" className="reading-contents-marker" />
        {chapters.map((chapter) => {
          const current = chapter.id === currentId;
          return <li key={chapter.id}>
            <a href={`#${chapter.id}`} aria-current={current ? "location" : undefined}
              className={`flex min-h-11 items-center py-1 text-label transition-colors duration-(--duration-base) ease-standard motion-reduce:transition-none [overflow-wrap:anywhere] lg:-ml-0.5 lg:border-l-2 lg:pl-4 lg:border-transparent ${current ? "font-semibold text-ink" : "text-primary underline underline-offset-4"}`}>
              {chapter.title}
            </a>
          </li>;
        })}
      </ol>
    </nav>}
  </>;
}
