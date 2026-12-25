import type { ReactNode } from "react";

import { AmbientMotionToggle } from "@/components/ambient-motion-toggle";
import { WorkScene } from "@/features/scenes/components/work-scene";
import { sceneArchClass, type SceneName } from "@/features/scenes/scene-names";

import { FocusHeadingOnNavigation } from "./focus-heading-on-navigation";
import { LessonLineArt } from "./line-art";
import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

export const detailHeadingId = "learning-page-title";

/**
 * The header of an author, work, or lesson page. Its surface and title are the shared
 * elements its catalog card morphs into (#184). It renders a real <header>, so pages can keep
 * it as the direct child of their <article>.
 */
export function DetailHeader({ kind, slug, eyebrow, title, scene, children }: {
  kind: LearningRecordKind;
  slug: string;
  /** Short context above the title, such as „Автор“ or the lesson's topic. */
  eyebrow: ReactNode;
  title: string;
  /** The picture of the work, or of one of the author's works. A lesson has a line drawing instead. */
  scene?: SceneName;
  /** Metadata and links under the title. */
  children?: ReactNode;
}) {
  return <SharedElement kind={kind} slug={slug} part="surface">
    <header className="flex flex-col-reverse gap-6 overflow-hidden rounded-lg bg-surface-card px-4 py-6 sm:flex-row sm:items-center sm:justify-between md:px-8 md:py-8">
      <div className="min-w-0 flex-1">
        <div className="text-label text-muted">{eyebrow}</div>
      <SharedElement kind={kind} slug={slug} part="title">
        <h1 id={detailHeadingId} tabIndex={-1} className="mt-3 max-w-reading text-display-lg">{title}</h1>
      </SharedElement>
      {children && <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">{children}</div>}
      </div>
      {scene
        ? <div className="relative mx-auto w-44 shrink-0 sm:mx-0 md:w-60">
          <WorkScene name={scene} className={sceneArchClass} />
          <div className="absolute -bottom-2 -right-2"><AmbientMotionToggle /></div>
        </div>
        : <LessonLineArt className="hidden size-28 shrink-0 sm:block md:size-32" />}
      <FocusHeadingOnNavigation headingId={detailHeadingId} />
    </header>
  </SharedElement>;
}
