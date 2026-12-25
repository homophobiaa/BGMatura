"use client";

import { ChevronDown, LayoutDashboard, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";

import { brandName } from "@/lib/brand";
import { isFocusRoute } from "@/lib/route-motion";
import { cn } from "@/lib/utils";

import { BrandMark } from "./brand-mark";

type Account = { name: string; role: "admin" | "student" } | null;

/** `undefined` while loading or when sign-in is unavailable, so the header shows nothing rather than a wrong button. */
function useAccount(): Account | undefined {
  const [account, setAccount] = useState<Account | undefined>(undefined);
  useEffect(() => {
    let active = true;
    fetch("/api/account/me", { credentials: "same-origin" })
      .then((response) => (response.ok ? response.json() : undefined))
      .then((body: { user: Account } | undefined) => { if (active && body) setAccount(body.user); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  return account;
}

async function signOut() {
  try { await fetch("/api/auth/sign-out", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: "{}" }); }
  finally { window.location.assign("/"); }
}

/** Closes a popup when the student presses or taps anywhere outside `container`. */
function useCloseOnOutsidePress(open: boolean, container: RefObject<HTMLElement | null>, close: () => void) {
  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) closeRef.current();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, container]);
}

const destinations = [
  { href: "/uchi", label: "Учи" },
  { href: "/literatura", label: "Литература" },
  { href: "/balgarski-ezik", label: "Български език" },
  { href: "/testove", label: "Тестове" },
  { href: "/matura", label: "Пробна матура" },
];

function isCurrent(href: string, pathname: string): boolean {
  if (pathname === href || pathname.startsWith(`${href}/`)) return true;
  // An author page belongs to the literature catalogue.
  return href === "/literatura" && pathname.startsWith("/avtori/");
}

const motion = "transition duration-(--duration-fast) ease-standard motion-reduce:transition-none";

/**
 * A navigation link. Hover draws a bar under the label that grows from the left: a decorative
 * underline (DESIGN.md 10.3), so nothing moves. The current page keeps `aria-current` and carries
 * the one active indicator (`NavIndicator`), which slides to the new link on navigation.
 * „Пробна матура“ is the primary action (DESIGN.md section 2).
 */
const barLink =
  "relative inline-flex min-h-11 items-center rounded-md px-3 text-label " +
  "after:pointer-events-none after:absolute after:inset-x-3 after:bottom-2 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-pill " +
  "after:transition-transform after:duration-(--duration-base) after:ease-enter motion-reduce:after:transition-none " +
  "hover:after:scale-x-100 aria-[current=page]:after:hidden";

/**
 * The bar under the current navigation link. There is only ever one, and it has a view transition
 * name (`site-nav-indicator`, src/app/site-motion.css), so on a navigation the browser morphs it
 * from the old link to the new one: it slides along the navigation instead of jumping.
 */
function NavIndicator({ onPrimary = false }: { onPrimary?: boolean }) {
  return <span aria-hidden="true" className={cn("site-nav-indicator", onPrimary ? "bg-on-primary" : "bg-primary")} />;
}

function desktopLinkClass(href: string) {
  return href === "/matura"
    ? cn(barLink, motion, "ml-1 bg-primary px-4 text-on-primary after:bg-on-primary hover:bg-primary-active aria-[current=page]:bg-primary-active")
    : cn(barLink, motion, "text-ink after:bg-primary hover:text-primary-active");
}

function AccountMenu({ account }: { account: NonNullable<Account> }) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useCloseOnOutsidePress(open, container, () => setOpenPath(null));

  const itemClass = cn("flex min-h-11 w-full items-center rounded-md px-3 text-left text-label text-ink hover:bg-surface-soft", motion);

  return <div ref={container} className="relative" onKeyDown={(event) => {
    if (event.key === "Escape" && open) { setOpenPath(null); button.current?.focus(); }
  }}>
    <button ref={button} type="button" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpenPath(open ? null : pathname)}
      className={cn("inline-flex min-h-11 max-w-48 items-center gap-2 rounded-md border border-border-control px-3 text-label text-ink hover:bg-surface-soft aria-expanded:bg-surface-soft", motion)}>
      <span className="truncate">{account.name}</span>
      <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform duration-(--duration-base) ease-standard motion-reduce:transition-none", open && "rotate-180")} />
    </button>
    {open && <div id="account-menu"
      className={cn(
        "absolute right-0 top-full z-30 mt-2 grid w-60 gap-1 rounded-lg border border-hairline bg-canvas p-2 shadow-[0_1px_3px_rgba(20,20,19,0.08)]",
        "origin-top-right transition-[opacity,scale] duration-(--duration-base) ease-enter starting:scale-96 starting:opacity-0 motion-reduce:transition-none",
      )}>
      <Link href="/profil" className={itemClass} onClick={() => setOpenPath(null)}>Профил</Link>
      <Link href="/istoriya" className={itemClass} onClick={() => setOpenPath(null)}>Моята история</Link>
      {account.role === "admin" ? <Link href="/admin" className={itemClass} onClick={() => setOpenPath(null)}>Админ панел</Link> : null}
      <div className="my-1 border-t border-hairline" />
      <button type="button" className={itemClass} onClick={() => { void signOut(); }}>Изход</button>
    </div>}
  </div>;
}

export function SiteNavigation() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const account = useAccount();
  useCloseOnOutsidePress(open, header, () => setOpenPath(null));

  function closeMenu() { setOpenPath(null); }

  function mobileAccountLinks() {
    if (account === undefined) return null;
    const linkClass = cn("flex min-h-12 items-center rounded-md px-3 text-body text-ink hover:bg-surface-soft", motion);
    if (account === null) return <Link href="/vhod" className={linkClass} onClick={closeMenu}>Вход</Link>;
    return <>
      <p className="px-3 pb-1 text-caption text-muted">Влязъл си като <span className="text-ink">{account.name}</span></p>
      <Link href="/profil" className={linkClass} onClick={closeMenu}>Профил</Link>
      <Link href="/istoriya" className={linkClass} onClick={closeMenu}>Моята история</Link>
      {account.role === "admin" ? <Link href="/admin" className={linkClass} onClick={closeMenu}>Админ панел</Link> : null}
      <button type="button" className={cn(linkClass, "w-full text-left")} onClick={() => { void signOut(); }}>Изход</button>
    </>;
  }

  // Sticky everywhere except the focus screens, which pin their own bar (src/lib/route-motion.ts).
  const sticky = !isFocusRoute(pathname);

  // Styles and the scroll-linked condensing: `.site-header` in src/app/site-motion.css.
  return <header ref={header} data-sticky={sticky ? "" : undefined} className="site-header" onKeyDown={(event) => {
    if (event.key === "Escape" && open) { closeMenu(); menuButton.current?.focus(); }
  }}>
    {/* The visible bar: it condenses and gains a shadow as the page scrolls, while the header's own box keeps its height. */}
    <div aria-hidden="true" className="site-header-surface" />
    <a href="#main-content" className="sr-only z-50 rounded-md bg-canvas p-4 text-primary underline focus:not-sr-only focus:absolute focus:left-4 focus:top-4">Към съдържанието</a>
    <div className="site-header-row mx-auto flex min-h-18 max-w-[1200px] items-center justify-between gap-4 px-4">
      <Link href="/" aria-label={`${brandName} — начало`}
        className={cn("site-header-logo brand-link inline-flex min-h-11 items-center gap-2.5 font-serif text-title text-ink underline decoration-transparent decoration-2 underline-offset-8 hover:decoration-coral-decorative", motion)}>
        <BrandMark />{brandName}
      </Link>

      <div className="hidden items-center gap-3 lg:flex">
        <nav aria-label="Основна навигация" className="flex items-center gap-1">
          {destinations.map(({ href, label }) => {
            const current = isCurrent(href, pathname);
            return <Link key={href} href={href} aria-current={current ? "page" : undefined} className={desktopLinkClass(href)}>
              {label}{current ? <NavIndicator onPrimary={href === "/matura"} /> : null}
            </Link>;
          })}
        </nav>
        {/* Holds its place while the account is loading, so the navigation does not shift when it arrives. */}
        <Link href="/tarsene" aria-label="Търсене" aria-current={isCurrent("/tarsene", pathname) ? "page" : undefined}
          className={cn("inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-surface-soft aria-[current=page]:bg-surface-strong", motion)}>
          <Search aria-hidden="true" className="size-5" />
        </Link>
        <div className="flex min-w-24 items-center justify-end gap-2 border-l border-hairline pl-3">
          {account?.role === "admin" ? <Link href="/admin" aria-current={isCurrent("/admin", pathname) ? "page" : undefined}
            className={cn("inline-flex min-h-11 items-center gap-2 rounded-md border border-border-control px-3 text-label text-ink hover:bg-surface-soft aria-[current=page]:bg-surface-strong", motion)}>
            <LayoutDashboard aria-hidden="true" className="size-4" /> Админ панел
          </Link> : null}
          {account === null ? <Link href="/vhod" className={desktopLinkClass("/vhod")}>Вход</Link> : null}
          {account ? <AccountMenu account={account} /> : null}
          {account === undefined ? <span aria-hidden="true" className="min-h-11" /> : null}
        </div>
      </div>

      <button ref={menuButton} type="button" aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpenPath(open ? null : pathname)}
        className={cn("inline-flex min-h-11 items-center gap-2 rounded-md border border-border-control bg-canvas px-4 text-label text-ink hover:bg-surface-soft aria-expanded:bg-surface-strong lg:hidden", motion)}>
        {open ? <X key="close" aria-hidden="true" className="site-menu-icon size-5" /> : <Menu key="open" aria-hidden="true" className="site-menu-icon size-5" />} Меню
      </button>
    </div>

    {/* A dimmed backdrop under the open menu: a press on it closes the menu (useCloseOnOutsidePress). */}
    {open && <div aria-hidden="true" className="site-menu-backdrop lg:hidden" />}
    {open && <div id="mobile-navigation" className="site-menu absolute inset-x-0 top-full border-b border-hairline bg-canvas shadow-[0_12px_24px_-12px_rgba(20,20,19,0.25)] lg:hidden">
      <div className="mx-auto grid max-w-[1200px] gap-4 px-4 pb-6 pt-2">
        <form role="search" action="/tarsene" onSubmit={closeMenu} className="site-menu-item relative">
          <label htmlFor="mobile-search" className="sr-only">Търсене</label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted" />
          <input id="mobile-search" name="q" type="search" placeholder="Търси автор, творба или урок" maxLength={100}
            className="min-h-12 w-full rounded-md border border-border-control bg-canvas pl-10 pr-3 text-body text-ink placeholder:text-muted" />
        </form>
        <nav aria-label="Мобилна навигация" className="grid gap-1">
          {destinations.map(({ href, label }, index) => {
            const current = isCurrent(href, pathname);
            return <Link key={href} href={href} aria-current={current ? "page" : undefined} onClick={closeMenu}
              style={{ "--menu-index": index + 1 } as CSSProperties}
              className={cn(
                "site-menu-item flex min-h-12 items-center justify-between rounded-md px-3 text-body",
                motion,
                href === "/matura" ? "mt-2 bg-primary font-medium text-on-primary hover:bg-primary-active" : "text-ink hover:bg-surface-soft",
                current && href !== "/matura" && "bg-surface-card font-medium",
              )}>
              {label}
              {current ? <span aria-hidden="true" className={cn("size-2 rounded-pill", href === "/matura" ? "bg-on-primary" : "bg-primary")} /> : null}
            </Link>;
          })}
        </nav>
        {account !== undefined ? <div className="grid gap-1 border-t border-hairline pt-3">{mobileAccountLinks()}</div> : null}
      </div>
    </div>}
  </header>;
}
