"use client";

import { useEffect, useRef } from "react";

const leaveQuestion = "Има отговори, които още не са запазени. Ако излезеш сега, може да ги загубиш. Да изляза ли?";

/**
 * Warns before leaving while answers are not saved yet. Closing or reloading the tab uses the browser's
 * own `beforeunload` prompt (its wording is the browser's, and some mobile browsers skip it). Links
 * inside the site ask first. Nothing traps the student: they can always leave, and the exam keeps its
 * saved answers and its clock on the server.
 */
export function useLeaveWarning(hasUnsavedWork: boolean) {
  const active = useRef(hasUnsavedWork);
  useEffect(() => { active.current = hasUnsavedWork; }, [hasUnsavedWork]);

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (!active.current) return;
      event.preventDefault();
      // Older browsers need a value; the text itself is replaced by the browser's own.
      event.returnValue = "";
    }

    function confirmLinkClick(event: MouseEvent) {
      if (!active.current || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;
      if (!window.confirm(leaveQuestion)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", confirmLinkClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", confirmLinkClick, true);
    };
  }, []);
}
