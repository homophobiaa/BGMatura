// @vitest-environment jsdom
import "@/test-support/dom";

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { noCatalogFilters, type CatalogFilters } from "../catalog-filters";
import { LiteratureFilters } from "./catalog-filters";

const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

const facets = { authors: [{ name: "Иван Вазов", slug: "ivan-vazov" }], genres: ["роман"], topics: [{ title: "Природата", slug: "prirodata" }] };
const form = (filters: CatalogFilters) => <LiteratureFilters filters={filters} {...facets} />;
const search = () => screen.getByLabelText("Заглавие или автор");
const lastAddress = () => new URL(String(replace.mock.lastCall?.[0]), "https://example.test");

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); replace.mockReset(); vi.useRealTimers(); });

it("asks once after a pause in typing, and at once for a choice", () => {
  render(form(noCatalogFilters));
  fireEvent.change(search(), { target: { value: "ва" } });
  fireEvent.change(search(), { target: { value: "вазов" } });
  expect(replace).not.toHaveBeenCalled();
  act(() => { vi.advanceTimersByTime(300); });
  expect(replace).toHaveBeenCalledTimes(1);
  expect(lastAddress().searchParams.get("q")).toBe("вазов");
  fireEvent.change(screen.getByLabelText("Жанр"), { target: { value: "роман" } });
  expect(Object.fromEntries(lastAddress().searchParams)).toEqual({ q: "вазов", genre: "роман" });
});

it("never takes back letters typed while an answer was on its way", () => {
  const { rerender } = render(form(noCatalogFilters));
  fireEvent.change(search(), { target: { value: "ваз" } });
  act(() => { vi.advanceTimersByTime(300); });
  fireEvent.change(search(), { target: { value: "вазов" } });
  rerender(form({ ...noCatalogFilters, query: "ваз" }));
  expect(search()).toHaveProperty("value", "вазов");
});

it("follows a link on the page, and a theme replaces the school year", () => {
  const { rerender } = render(form({ ...noCatalogFilters, schoolYear: 12 }));
  fireEvent.change(screen.getByLabelText("Тема"), { target: { value: "prirodata" } });
  expect(Object.fromEntries(lastAddress().searchParams)).toEqual({ topic: "prirodata" });
  rerender(form({ ...noCatalogFilters, topic: "prirodata" }));
  rerender(form(noCatalogFilters));
  expect(screen.getByLabelText("Тема")).toHaveProperty("value", "");
  expect(screen.queryByRole("link", { name: "Изчисти филтрите" })).toBeNull();
  // The same theme again, this time through its link.
  rerender(form({ ...noCatalogFilters, topic: "prirodata" }));
  expect(screen.getByLabelText("Тема")).toHaveProperty("value", "prirodata");
});
