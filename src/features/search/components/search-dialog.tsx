"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";

import { cn } from "@/lib/utils";
import { LiveSearch } from "./live-search";

/**
 * Search from any page: the button in the header, or Ctrl+K (Cmd+K). The button is a link to /tarsene, so it also
 * works without JavaScript and opens in a new tab like any link.
 */
export function SearchDialog({ current, className }: { current: boolean; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    // The browser would focus the first button; a visitor who opens the search wants to type.
    dialog.current?.querySelector("input")?.focus();
  }, [open]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" && event.code !== "KeyK") return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      setOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function openFromLink(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setOpen(true);
  }

  /** A chosen result, or a press beside the panel, closes the search. */
  function closeWhenDone(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    if (event.target === dialog.current || event.target.closest("a")) dialog.current?.close();
  }

  return <>
    <Link href="/tarsene" aria-label="Търсене" aria-current={current ? "page" : undefined} onClick={openFromLink}
      className={cn("inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-surface-soft aria-[current=page]:bg-surface-strong", className)}>
      <Search aria-hidden="true" className="size-5" />
    </Link>
    {open && <dialog ref={dialog} aria-label="Търсене" className="search-dialog" onClick={closeWhenDone} onClose={() => setOpen(false)}>
      <div className="search-dialog-panel">
        <button type="button" aria-label="Затвори търсенето" onClick={() => dialog.current?.close()} className="mb-1 ml-auto grid size-11 place-items-center rounded-pill text-ink hover:bg-surface-soft"><X aria-hidden="true" className="size-6" /></button>
        <LiveSearch />
      </div>
    </dialog>}
  </>;
}
