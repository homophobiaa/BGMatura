import Link from "next/link";

import { WorkScene } from "@/features/scenes/components/work-scene";
import { sceneArchClass, type SceneName } from "@/features/scenes/scene-names";

import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

/** Two pictures side by side on phones, never a strip that scrolls sideways (DESIGN.md 7). */
export const sceneGridClass = "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-12 lg:grid-cols-4";

/** Many small pictures: three side by side on phones, so that a whole catalogue stays short. */
export const smallSceneGridClass = "grid grid-cols-3 gap-x-3 gap-y-6 sm:gap-x-5";

/** The title link stretches over the whole card, so the card is one large target. */
const stretchedLinkClass = "focus-visible:outline-none after:absolute after:-inset-0.5 after:rounded-lg focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-pen [overflow-wrap:anywhere]";

/**
 * A work, or an author, as a picture: the scene in its arch stands on the page by itself, with the title and
 * one quiet line under it. No box, tags or call to action around it. The picture and title morph into the
 * detail page header (#184), so the link prefetches the full page.
 */
export function SceneCard({ kind, slug, href, title, titleLevel = "h2", scene, detail, small = false }: {
  kind: LearningRecordKind;
  slug: string;
  href: string;
  title: string;
  titleLevel?: "h2" | "h3" | "h4";
  scene: SceneName;
  /** For `smallSceneGridClass`. */
  small?: boolean;
  /** The author of a work, or how many works an author has. */
  detail?: string | undefined;
}) {
  const Heading = titleLevel;
  return <div className="scene-card group relative min-w-0">
    <SharedElement kind={kind} slug={slug} part="picture" share="learning-picture learning-picture-close">
      <WorkScene name={scene} className={`scene-card-picture ${sceneArchClass}`} />
    </SharedElement>
    <SharedElement kind={kind} slug={slug} part="title">
      <Heading className={`font-serif font-extrabold leading-tight text-ink ${small ? "mt-3 text-[1.0625rem] hyphens-auto md:text-[1.25rem]" : "mt-4 text-[1.25rem] md:text-[1.5rem]"}`}>
        <Link href={href} prefetch={true} className={`decoration-2 underline-offset-4 group-hover:underline ${stretchedLinkClass}`}>{title}</Link>
      </Heading>
    </SharedElement>
    {detail && <p className={`mt-1 text-muted ${small ? "text-caption leading-snug" : ""}`}>{detail}</p>}
  </div>;
}
