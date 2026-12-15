// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SiteNavigation } from "./site-navigation";

let pathname = "/testove";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

function respondWith(user: { name: string; role: "admin" | "student" } | null) {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(JSON.stringify({ user }), { status: 200 }))));
}

beforeEach(() => { pathname = "/testove"; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("SiteNavigation", () => {
  it("marks the current destination, also for an author page under Литература", () => {
    respondWith(null);
    const { rerender } = render(<SiteNavigation />);
    const main = screen.getByRole("navigation", { name: "Основна навигация" });
    expect(main.querySelector('[aria-current="page"]')?.textContent).toBe("Тестове");

    pathname = "/avtori/ivan-vazov";
    rerender(<SiteNavigation />);
    expect(main.querySelector('[aria-current="page"]')?.textContent).toBe("Литература");
  });

  it("offers sign-in to a visitor once the account is known", async () => {
    respondWith(null);
    render(<SiteNavigation />);
    expect(await screen.findByRole("link", { name: "Вход" })).toBeDefined();
  });

  it("keeps a signed-in student's links in a profile menu that Escape and an outside press close", async () => {
    respondWith({ name: "Мария", role: "student" });
    const user = userEvent.setup();
    render(<><SiteNavigation /><p>Съдържание</p></>);

    const profile = await screen.findByRole("button", { name: "Мария" });
    expect(screen.queryByRole("button", { name: "Изход" })).toBeNull();

    await user.click(profile);
    expect(profile.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "Моята история" }).getAttribute("href")).toBe("/istoriya");
    expect(screen.getByRole("link", { name: "Профил" }).getAttribute("href")).toBe("/profil");
    expect(screen.getByRole("button", { name: "Изход" })).toBeDefined();
    expect(screen.queryByRole("link", { name: /Админ панел/ })).toBeNull();

    await user.keyboard("{Escape}");
    expect(profile.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(profile);

    await user.click(profile);
    await user.click(screen.getByText("Съдържание"));
    expect(profile.getAttribute("aria-expanded")).toBe("false");
  });

  it("shows the administration link to an admin only", async () => {
    respondWith({ name: "Редактор", role: "admin" });
    const user = userEvent.setup();
    render(<SiteNavigation />);
    // Visible in the header without opening anything, and again inside the account menu.
    expect((await screen.findByRole("link", { name: /Админ панел/ })).getAttribute("href")).toBe("/admin");
    await user.click(await screen.findByRole("button", { name: "Редактор" }));
    const links = screen.getAllByRole("link", { name: /Админ панел/ });
    expect(links).toHaveLength(2);
    expect(links.every((link) => link.getAttribute("href") === "/admin")).toBe(true);
  });

  it("opens the phone menu with every destination and the account, and closes it with Escape", async () => {
    respondWith({ name: "Мария", role: "student" });
    const user = userEvent.setup();
    render(<SiteNavigation />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Мария" })).toBeDefined());

    const menu = screen.getByRole("button", { name: "Меню" });
    await user.click(menu);
    expect(menu.getAttribute("aria-expanded")).toBe("true");
    const mobile = screen.getByRole("navigation", { name: "Мобилна навигация" });
    expect(Array.from(mobile.querySelectorAll("a"), (link) => link.textContent)).toEqual(["Учи", "Литература", "Български език", "Тестове", "Пробна матура"]);
    expect(screen.getAllByRole("button", { name: "Изход" })).toHaveLength(1);

    await user.keyboard("{Escape}");
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(menu);
  });

  it("is sticky on public pages but not on the exam, practice, and admin screens, which pin their own bar", () => {
    respondWith(null);
    const { container, rerender } = render(<SiteNavigation />);
    const header = () => container.querySelector("header.site-header");
    expect(header()?.hasAttribute("data-sticky")).toBe(true);

    for (const focusPath of ["/matura/opit/attempt-1", "/testove/topic-1/attempt-1", "/admin/avtori"]) {
      pathname = focusPath;
      rerender(<SiteNavigation />);
      expect(header()?.hasAttribute("data-sticky"), focusPath).toBe(false);
    }
  });

  it("draws exactly one active-link indicator, inside the current link", () => {
    respondWith(null);
    pathname = "/literatura/pod-igoto";
    render(<SiteNavigation />);
    const main = screen.getByRole("navigation", { name: "Основна навигация" });
    const indicators = main.querySelectorAll(".site-nav-indicator");
    expect(indicators).toHaveLength(1);
    expect(indicators[0]?.closest("a")?.getAttribute("aria-current")).toBe("page");
    expect(indicators[0]?.getAttribute("aria-hidden")).toBe("true");
  });
});
