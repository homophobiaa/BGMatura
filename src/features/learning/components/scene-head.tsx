import type { ReactNode } from "react";

import { AmbientMotionToggle } from "@/components/ambient-motion-toggle";
import { WorkScene } from "@/features/scenes/components/work-scene";
import { isWideScene, panoramaOf, type SceneName } from "@/features/scenes/scene-names";

import { FocusHeadingOnNavigation } from "./focus-heading-on-navigation";
import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

export const detailHeadingId = "learning-page-title";

/**
 * The opening of a page with a landscape: a work or an author through the work's own scene, a catalogue through
 * the scene of the chosen theme, or a page about the language. The landscape goes across the whole window, with a dark
 * hill in front of it that carries the title. The hill is as tall as the text needs, so a long title never runs
 * over the picture. A record's title morphs from the card that led here (#184). Styles: src/app/study-pages.css.
 */
export function SceneHead({ record, headingId = detailHeadingId, scene, breadcrumbs, title, children }: {
  /** The work, author or lesson the page is about. A catalogue has none. */
  record?: { kind: LearningRecordKind; slug: string };
  headingId?: string;
  scene: SceneName | "wide-language" | "wide-exam";
  breadcrumbs: ReactNode;
  title: string;
  /** One or two short lines under the title. */
  children?: ReactNode;
}) {
  const heading = <h1 id={headingId} tabIndex={-1}>{title}</h1>;
  return <header className="scene-head full-bleed" data-low={record && record.kind !== "lesson" ? undefined : ""}>
    <WorkScene name={isWideScene(scene) ? scene : panoramaOf(scene)} className="scene-head-picture" />
    <div className="scene-head-text page-frame">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="scene-head-hill"><path d="M0 9C12-2 27-1 40 9C54 20 62 47 72 68C80 84 90 92 100 94V101H0Z" /></svg>
      <div className="scene-head-words">
        {breadcrumbs}
        {record ? <SharedElement {...record} part="title">{heading}</SharedElement> : heading}
        {children}
      </div>
    </div>
    <div className="scene-head-pause"><AmbientMotionToggle /></div>
    <FocusHeadingOnNavigation headingId={headingId} />
  </header>;
}
