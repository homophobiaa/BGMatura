import { describe, expect, it } from "vitest";
import { normalizeForSearch, parseSearchQuery, searchDocuments, type SearchDocument } from "./matching";

const documents: SearchDocument[] = [
  { kind: "author", href: "/avtori/vazov", title: "Иван Вазов", subtitle: "1850–1921", fields: ["Патриархът на българската литература."] },
  { kind: "work", href: "/literatura/pod-igoto", title: "Под игото", subtitle: "Иван Вазов", fields: ["Роман за Априлското въстание и Бяла черква."] },
  { kind: "work", href: "/literatura/epopeya", title: "Епопея на забравените", subtitle: "Иван Вазов", fields: ["Цикъл оди за героите."] },
  { kind: "lesson", href: "/balgarski-ezik/chlen", title: "Пълен и кратък член", subtitle: "Правопис", fields: [] },
];

describe("search matching", () => {
  it("ignores case with Bulgarian rules", () => {
    expect(normalizeForSearch("  ВАЗОВ   Иван ")).toBe("вазов иван");
    expect(searchDocuments(documents, "вазов").map(({ href }) => href)).toEqual(["/avtori/vazov", "/literatura/epopeya", "/literatura/pod-igoto"]);
  });

  it("ranks title starts before title contains before other fields", () => {
    expect(searchDocuments(documents, "под").map(({ href }) => href)[0]).toBe("/literatura/pod-igoto");
    expect(searchDocuments(documents, "член").map(({ href }) => href)).toEqual(["/balgarski-ezik/chlen"]);
  });

  it("needs every word, in any field", () => {
    expect(searchDocuments(documents, "вазов въстание").map(({ href }) => href)).toEqual(["/literatura/pod-igoto"]);
    expect(searchDocuments(documents, "вазов член")).toEqual([]);
  });

  it("shows an excerpt around the first match in a text field", () => {
    const [hit] = searchDocuments(documents, "въстание");
    expect(hit?.excerpt).toContain("Априлското въстание");
  });

  it("accepts only queries of at least two characters, cut to the maximum", () => {
    expect(parseSearchQuery(undefined)).toBeNull();
    expect(parseSearchQuery(" а ")).toBeNull();
    expect(parseSearchQuery(["Ботев", "x"])).toBe("Ботев");
    expect(parseSearchQuery("я".repeat(300))?.length).toBe(100);
  });
});
