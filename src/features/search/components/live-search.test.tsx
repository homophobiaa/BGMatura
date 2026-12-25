// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LiveSearch } from "./live-search";

const vazov = { kind: "author", href: "/avtori/ivan-vazov", title: "Иван Вазов", subtitle: null, excerpt: null } as const;
const novel = { kind: "work", href: "/literatura/pod-igoto", title: "Под игото", subtitle: "Иван Вазов · роман", excerpt: null } as const;

function answerWith(respond: (query: string) => Response) {
  const request = vi.fn((url: string) => Promise.resolve(respond(new URL(url, "http://localhost").searchParams.get("q") ?? "")));
  vi.stubGlobal("fetch", request);
  return request;
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("LiveSearch", () => {
  it("asks once for a quickly typed word and groups the results by kind", async () => {
    const request = answerWith(() => Response.json({ hits: [vazov, novel] }));
    render(<LiveSearch />);
    await userEvent.setup().type(screen.getByRole("searchbox", { name: "Какво търсиш?" }), "вазов");

    expect((await screen.findByRole("region", { name: "Автори" })).querySelector("a")?.getAttribute("href")).toBe(vazov.href);
    expect(screen.getByRole("region", { name: "Произведения" }).textContent).toContain("Под игото");
    expect(screen.queryByRole("region", { name: /Уроци/ })).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("2 резултата за „вазов“");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("does not ask for one letter, and says how many are needed", async () => {
    const request = answerWith(() => Response.json({ hits: [] }));
    render(<LiveSearch />);
    await userEvent.setup().type(screen.getByRole("searchbox"), "в");
    expect(screen.getByRole("heading", { name: "Напиши поне 2 букви" })).toBeDefined();
    expect(request).not.toHaveBeenCalled();
  });

  it("shows the server's results at once, without asking for them again", () => {
    const request = answerWith(() => Response.json({ hits: [] }));
    render(<LiveSearch initialText="вазов" initialHits={[vazov]} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe(vazov.href);
    expect(request).not.toHaveBeenCalled();
  });

  it("says so when nothing is found, and when the search fails keeps the last results", async () => {
    answerWith((query) => query === "вазов" ? new Response(null, { status: 503 }) : Response.json({ hits: [] }));
    const user = userEvent.setup();
    const { unmount } = render(<LiveSearch />);
    await user.type(screen.getByRole("searchbox"), "ъъъ");
    expect(await screen.findByRole("heading", { name: "Няма резултати за „ъъъ“" })).toBeDefined();
    unmount();

    render(<LiveSearch initialText="ваз" initialHits={[vazov]} />);
    await user.type(screen.getByRole("searchbox"), "ов");
    await waitFor(() => expect(screen.getByText(/Търсенето не успя/)).toBeDefined());
    expect(screen.getByRole("link").getAttribute("href")).toBe(vazov.href);
  });
});
