// @vitest-environment jsdom
import "@/test-support/dom";

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HomePage } from "./home-page";

const checkTrialAnswer = vi.hoisted(() => vi.fn());
vi.mock("../check-trial-answer", () => ({ checkTrialAnswer }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));

const work = { slug: "gradushka", title: "Градушка", author: "Пейо Яворов", scene: "gradushka" } as const;
const question = { id: "q1", type: "multiple-choice", prompt: "Тестов въпрос?", options: [{ id: "a", text: "Първи" }, { id: "b", text: "Втори" }] } as const;

afterEach(() => { cleanup(); checkTrialAnswer.mockReset(); });

describe("the home page", () => {
  it("says each thing once, in order, and leads to every part", () => {
    render(<HomePage works={[work]} question={question} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Влез в света на творбите");
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(["Всяка творба има свое място", "Опитай един въпрос", "Пробна матура като истинската"]);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/uchi", "/literatura/gradushka", "/literatura", "/matura"]);
  });

  it("stands without works or a question", () => {
    render(<HomePage works={[]} question={null} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(["Пробна матура като истинската"]);
  });
});

describe("the question on the home page", () => {
  it("asks the server and then shows the verdict, the right answer and the explanation", async () => {
    checkTrialAnswer.mockResolvedValue({ correct: false, correctOptionId: "b", explanation: "Тестово обяснение." });
    render(<HomePage works={[]} question={question} />);
    const check = screen.getByRole("button", { name: "Провери отговора" });
    expect(check).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("radio", { name: "Първи" }));
    fireEvent.click(check);
    expect(await screen.findByText("Тестово обяснение.")).toBeDefined();
    expect(document.activeElement?.textContent).toBe("Грешно");
    expect(checkTrialAnswer).toHaveBeenCalledWith({ questionId: "q1", selectedOptionId: "a" });
    expect(within(screen.getByRole("radio", { name: /Втори/ }).closest("label") as HTMLElement).getByText("Вярно")).toBeDefined();
    expect(screen.getByRole("button", { name: "Още въпроси" })).toBeDefined();
  });

  it("keeps the choice when the answer cannot be checked", async () => {
    checkTrialAnswer.mockRejectedValue(new Error("offline"));
    render(<HomePage works={[]} question={question} />);
    fireEvent.click(screen.getByRole("radio", { name: "Втори" }));
    fireEvent.click(screen.getByRole("button", { name: "Провери отговора" }));
    expect(await screen.findByText(/не можа да се провери/)).toBeDefined();
    expect(screen.getByRole("radio", { name: "Втори" })).toHaveProperty("checked", true);
  });
});
