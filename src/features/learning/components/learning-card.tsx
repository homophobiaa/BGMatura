import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { WorkScene } from "@/features/scenes/components/work-scene";
import { sceneArchClass, type SceneName } from "@/features/scenes/scene-names";

import { SharedElement } from "./shared-element";
import type { LearningRecordKind } from "./transition-names";

/** Two pictures side by side on phones, never a strip that scrolls sideways (DESIGN.md 7). */
export const sceneGridClass = "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-12 lg:grid-cols-4";

/** The title link stretches over the whole card, so the card is one large target. */
const stretchedLinkClass = "focus-visible:outline-none after:absolute after:-inset-0.5 after:rounded-lg focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-pen [overflow-wrap:anywhere]";

interface CardRecord {
  kind: LearningRecordKind;
  slug: string;
  href: string;
  title: string;
  titleLevel?: "h2" | "h3";
}

/**
 * A work, or an author, as a picture: the scene in its arch stands on the page by itself, with the title and
 * one quiet line under it. No box, tags or call to action around it. The picture and title morph into the
 * detail page header (#184), so the link prefetches the full page.
 */
export function SceneCard({ kind, slug, href, title, titleLevel = "h2", scene, detail }: CardRecord & {
  scene: SceneName;
  /** The author of a work, or how many works an author has. */
  detail?: string | undefined;
}) {
  const Heading = titleLevel;
  return <div className="scene-card group relative min-w-0">
    <SharedElement kind={kind} slug={slug} part="surface">
      <WorkScene name={scene} className={`scene-card-picture ${sceneArchClass}`} />
    </SharedElement>
    <SharedElement kind={kind} slug={slug} part="title">
      <Heading className="mt-4 font-serif text-[1.25rem] font-extrabold leading-tight text-ink md:text-[1.5rem]">
        <Link href={href} prefetch={true} className={`decoration-2 underline-offset-4 group-hover:underline ${stretchedLinkClass}`}>{title}</Link>
      </Heading>
    </SharedElement>
    {detail && <p className="mt-1 text-muted">{detail}</p>}
  </div>;
}

/**
 * A catalog card for a lesson. The whole card is one large target, while links inside `children` stay separately
 * clickable. Its surface and title morph into the detail page header (#184).
 */
export function LearningCard({ kind, slug, href, title, titleLevel = "h2", eyebrow, children, actionLabel }: CardRecord & {
  eyebrow?: ReactNode;
  children?: ReactNode;
  /** Decorative call to action at the bottom, for example „Прочети“. */
  actionLabel: string;
}) {
  const Heading = titleLevel;
  return <SharedElement kind={kind} slug={slug} part="surface">
    <div className="card-lift group flex h-full min-w-0 flex-col gap-3 rounded-lg bg-surface-card p-4 md:p-6">
      {eyebrow && <div className="text-caption text-muted">{eyebrow}</div>}
      <SharedElement kind={kind} slug={slug} part="title">
        <Heading className="font-serif text-title text-ink">
          <Link href={href} prefetch={true} className={`text-primary underline decoration-1 underline-offset-4 group-hover:decoration-2 ${stretchedLinkClass}`}>{title}</Link>
        </Heading>
      </SharedElement>
      {children && <div className="flex min-w-0 flex-col gap-3 [&_a]:relative [&_a]:z-10">{children}</div>}
      <p aria-hidden="true" className="mt-auto flex items-center gap-2 pt-2 text-label text-muted group-hover:text-primary">
        {actionLabel}<ArrowRight className="card-arrow size-4" />
      </p>
    </div>
  </SharedElement>;
}
