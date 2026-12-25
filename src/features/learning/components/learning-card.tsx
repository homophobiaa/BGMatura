import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { WorkScene } from "@/features/scenes/components/work-scene";
import { sceneArchClass, type SceneName } from "@/features/scenes/scene-names";

import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

/** Cards with a picture: two side by side on phones, never a strip that scrolls sideways (DESIGN.md 7). */
export const sceneGridClass = "grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4";

/**
 * A catalog card for a work, an author, or a lesson. The whole card is one large target: the
 * title link stretches over it, while links inside `children` stay separately clickable.
 * Its surface and title morph into the detail page header (#184), so the link prefetches the
 * full page: the morph only pairs when the next page can render in the same commit.
 */
export function LearningCard({ kind, slug, href, title, titleLevel = "h2", eyebrow, scene, children, actionLabel }: {
  kind: LearningRecordKind;
  slug: string;
  href: string;
  title: string;
  titleLevel?: "h2" | "h3";
  eyebrow?: ReactNode;
  /** The picture of the work, or of one of the author's works, in an arch above the text. */
  scene?: SceneName;
  children?: ReactNode;
  /** Decorative call to action at the bottom, for example „Прочети“. */
  actionLabel: string;
}) {
  const Heading = titleLevel;
  return <SharedElement kind={kind} slug={slug} part="surface">
    <div className={`card-lift group flex h-full min-w-0 flex-col gap-3 rounded-lg bg-surface-card ${scene ? "p-2 pb-4 md:p-3 md:pb-5" : "p-4 md:p-6"}`}>
      {scene && <WorkScene name={scene} className={sceneArchClass} />}
      <div className={`flex min-w-0 flex-1 flex-col gap-3 ${scene ? "px-2" : ""}`}>
      {eyebrow && <div className="text-caption text-muted">{eyebrow}</div>}
      <SharedElement kind={kind} slug={slug} part="title">
        <Heading className="font-serif text-title text-ink">
          <Link href={href} prefetch={true}
            className="text-primary underline decoration-1 underline-offset-4 group-hover:decoration-2 focus-visible:outline-none after:absolute after:-inset-0.5 after:rounded-lg focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-pen [overflow-wrap:anywhere]">
            {title}
          </Link>
        </Heading>
      </SharedElement>
      {children && <div className="flex min-w-0 flex-col gap-3 [&_a]:relative [&_a]:z-10">{children}</div>}
      <p aria-hidden="true" className="mt-auto flex items-center gap-2 pt-2 text-label text-muted group-hover:text-primary">
        {actionLabel}<ArrowRight className="card-arrow size-4" />
      </p>
      </div>
    </div>
  </SharedElement>;
}
