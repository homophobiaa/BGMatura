import type { ReactNode } from "react";

import { AmbientMotionToggle } from "@/components/ambient-motion-toggle";
import type { WideSceneName } from "../scene-names";
import { WorkScene } from "./work-scene";

/** A landscape with one sheet of paper on it, for a page with a single thing to do: start an exam, sign in, find the way back. */
export function PaperScene({ scene, children }: { scene: WideSceneName; children: ReactNode }) {
  return <div className="paper-scene full-bleed">
    <WorkScene name={scene} className="paper-scene-picture" />
    <div className="page-frame"><div className="scene-paper">{children}</div></div>
    <div className="paper-scene-pause"><AmbientMotionToggle /></div>
  </div>;
}
