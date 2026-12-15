// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import { forgetActiveExam, isResumable, readActiveExamRecord, rememberActiveExam } from "./active-exam-record";

const attemptId = "00000000-0000-4000-8000-0000000000aa";

describe("active exam record", () => {
  afterEach(() => { window.localStorage.clear(); });

  it("remembers only the id, title and deadline, and forgets only the same attempt", () => {
    rememberActiveExam({ attemptId, title: "Вариант 1", deadline: "2030-01-01T10:00:00.000Z" });
    expect(readActiveExamRecord()).toEqual({ attemptId, title: "Вариант 1", deadline: "2030-01-01T10:00:00.000Z" });
    forgetActiveExam("00000000-0000-4000-8000-0000000000bb");
    expect(readActiveExamRecord()).not.toBeNull();
    forgetActiveExam(attemptId);
    expect(readActiveExamRecord()).toBeNull();
  });

  it("ignores malformed storage", () => {
    window.localStorage.setItem("bgmatura:active-exam", "{\"attemptId\":\"nope\"}");
    expect(readActiveExamRecord()).toBeNull();
  });

  it("offers a record only before its deadline", () => {
    const record = { attemptId, title: "Вариант", deadline: "2030-01-01T10:00:00.000Z" };
    expect(isResumable(record, Date.parse("2030-01-01T09:59:59.000Z"))).toBe(true);
    expect(isResumable(record, Date.parse("2030-01-01T10:00:00.000Z"))).toBe(false);
    expect(isResumable(null, 0)).toBe(false);
  });
});
