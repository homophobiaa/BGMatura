import type { ReactNode } from "react";

import { BackToTop } from "@/components/back-to-top";
import type { ContentChapter } from "@/components/learning-content";

import { detailHeadingId } from "./detail-header";
import { ReadingProgress } from "./reading-progress";
import { RevealOnApproach } from "./reveal-on-approach";

const readingBodyId = "reading-body";

/**
 * The body of a lesson or work page: the table of contents and reading progress first (a side
 * column on wide screens), then the text. The table of contents precedes the text in the DOM, so
 * the visual order and the reading order are the same. A back-to-top button appears once the reader
 * is a screen down.
 */
export function ReadingLayout({ articleId, chapters, children }: {
  articleId: string;
  chapters: ContentChapter[];
  children: ReactNode;
}) {
  const hasContents = chapters.length > 1;
  return <div className={hasContents ? "grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12" : ""}>
    <ReadingProgress articleId={articleId} chapters={chapters} />
    <div id={readingBodyId} className="learning-reveal reading-body min-w-0 space-y-12">
      {children}
    </div>
    <RevealOnApproach containerId={readingBodyId} />
    <BackToTop headingId={detailHeadingId} />
  </div>;
}
