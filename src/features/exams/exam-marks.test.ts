import { describe, expect, it } from "vitest";

import { parseMarks } from "./exam-marks";

describe("marked tasks", () => {
  it("reads what was stored and ignores anything else", () => {
    expect(parseMarks('["a","b"]')).toEqual(["a", "b"]);
    expect(parseMarks('["a",1,null]')).toEqual(["a"]);
    for (const broken of [null, "", "{", '{"a":1}']) expect(parseMarks(broken)).toEqual([]);
  });
});
