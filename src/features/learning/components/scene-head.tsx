import type { ReactNode } from "react";

import { AmbientMotionToggle } from "@/components/ambient-motion-toggle";
import { WorkScene } from "@/features/scenes/components/work-scene";
import { panoramaOf, type SceneName } from "@/features/scenes/scene-names";

import { FocusHeadingOnNavigation } from "./focus-heading-on-navigation";
import { detailHeadingId } from "./detail-header";
import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

/**
 * The opening of a page about a work or an author: the work's own landscape across the whole window, and a dark
 * hill in front of it that carries the title. The hill is as tall as the text needs, so a long title never runs
 * over the picture. The title morphs from the card that led here (#184). Styles: src/app/study-pages.css.
 */
export function SceneHead({ kind, slug, scene, breadcrumbs, title, children }: {
  kind: LearningRecordKind;
  slug: string;
  scene: SceneName;
  breadcrumbs: ReactNode;
  title: string;
  /** One or two short lines under the title. */
  children?: ReactNode;
}) {
  return <header className="scene-head full-bleed">
    <WorkScene name={panoramaOf(scene)} className="scene-head-picture" />
    <div className="scene-head-text page-frame">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="scene-head-hill"><path d="M0 9C12-2 27-1 40 9C54 20 62 47 72 68C80 84 90 92 100 94V101H0Z" /></svg>
      <div className="scene-head-words">
        {breadcrumbs}
        <SharedElement kind={kind} slug={slug} part="title">
          <h1 id={detailHeadingId} tabIndex={-1}>{title}</h1>
        </SharedElement>
        {children}
      </div>
    </div>
    <div className="scene-head-pause"><AmbientMotionToggle /></div>
    <FocusHeadingOnNavigation headingId={detailHeadingId} />
  </header>;
}
