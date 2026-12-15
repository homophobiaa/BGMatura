import { cn } from "@/lib/utils";

import styles from "./home.module.css";

/**
 * Decorative line art for the homepage title scene, drawn with `ink` and `coral-decorative` on cream
 * (DESIGN.md section 6). Every piece is hidden from assistive technology and carries no text, so
 * nothing essential lives in it. Its finished state is the markup; the CSS module animates from it.
 * Ruled lines are a CSS gradient rather than elements, which keeps the markup small.
 */

/** A book whose cover turns open while the title scene is pinned. */
export function BookArt() {
  return <div aria-hidden="true" className={styles.book}>
    <div className={cn(styles.page, styles.pageRight)}><span className={styles.lines} /></div>
    <div className={styles.cover}>
      <div className={cn(styles.face, styles.coverFront)} />
      <div className={cn(styles.face, styles.coverBack)}><span className={styles.lines} /></div>
    </div>
    <span className={styles.ribbon} />
  </div>;
}
