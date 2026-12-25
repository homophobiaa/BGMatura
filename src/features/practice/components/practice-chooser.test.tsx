// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PracticeCatalog } from "../practice-selection";
import { PracticeChooser } from "./practice-chooser";

const api = vi.hoisted(() => ({ startPracticeAttempt: vi.fn(), retryPracticeMistakes: vi.fn() }));
vi.mock("./practice-api", () => api);
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/features/scenes/components/work-scene", () => ({ WorkScene: () => null }));

const catalog: PracticeCatalog = {
  topics: [
    { id: "t11", title: "Природата", slug: "prirodata", subject: "LITERATURE", questionCount: 8 },
    { id: "t11b", title: "Родното и чуждото", slug: "rodnoto-i-chuzhdoto", subject: "LITERATURE", questionCount: 6 },
    { id: "t12", title: "Любовта", slug: "lyubovta", subject: "LITERATURE", questionCount: 30 },
    { id: "bg", title: "Правопис", slug: "pravopis", subject: "BULGARIAN_LANGUAGE", questionCount: 3 },
  ],
  works: [{ id: "w", title: "Спи езерото", author: "Пенчо Славейков", questionCount: 2 }],
  groups: [
    { topicIds: ["t11"], workIds: ["w"], count: 2 }, { topicIds: ["t11"], workIds: [], count: 6 }, { topicIds: ["t11b"], workIds: [], count: 6 },
    { topicIds: ["t12"], workIds: [], count: 30 }, { topicIds: ["bg"], workIds: [], count: 3 },
  ],
};
const start = () => screen.getByRole("button", { name: /^Започни/ }).textContent;
afterEach(cleanup);

describe("PracticeChooser", () => {
  it("always says what will start, for topics, works, a whole year and everything", async () => {
    const user = userEvent.setup();
    render(<PracticeChooser catalog={catalog} />);
    expect(start()).toBe("Започни 10 въпроса по всички теми");

    await user.click(screen.getByRole("checkbox", { name: /Правопис/ }));
    expect(start()).toBe("Започни 3 въпроса по „Правопис“");
    await user.click(screen.getByRole("checkbox", { name: /Спи езерото/ }));
    expect(start()).toBe("Започни 5 въпроса по 1 тема и 1 произведение");

    await user.click(screen.getByRole("button", { name: "Изчисти избора" }));
    expect(start()).toBe("Започни 10 въпроса по всички теми");
    await user.click(screen.getByRole("button", { name: "Целият 11. клас" }));
    expect(screen.getByText("Налични: 14 въпроса")).toBeTruthy();
    expect(start()).toBe("Започни 10 въпроса по 2 теми");
    await user.click(screen.getByRole("button", { name: "Целият 11. клас" }));
    expect(start()).toBe("Започни 10 въпроса по всички теми");
  });

  it("sends the choice, and keeps 'as many as possible' when the choice grows", async () => {
    api.startPracticeAttempt.mockResolvedValue({ ok: false, message: "Проба." });
    const user = userEvent.setup();
    render(<PracticeChooser catalog={catalog} />);
    await user.click(screen.getByRole("checkbox", { name: /Любовта/ }));
    await user.click(screen.getByRole("radio", { name: "30 въпроса" }));
    await user.click(screen.getByRole("checkbox", { name: /Природата/ }));
    expect(start()).toBe("Започни 38 въпроса по 2 теми");
    await user.click(screen.getByRole("button", { name: /^Започни/ }));
    expect(api.startPracticeAttempt).toHaveBeenCalledWith({ topicIds: ["t12", "t11"], workIds: [], size: 38 });
    expect(await screen.findByText("Проба.")).toBeTruthy();
  });
});
