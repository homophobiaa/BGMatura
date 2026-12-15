import { describe, expect, it } from "vitest";

import { learningTransitionName } from "./transition-names";

describe("learningTransitionName", () => {
  it("is stable, kind-scoped, and a valid identifier", () => {
    expect(learningTransitionName("work", "pod-igoto", "title")).toBe("learning-work-title-pod-igoto");
    expect(learningTransitionName("author", "pod-igoto", "title")).not.toBe(learningTransitionName("work", "pod-igoto", "title"));
    expect(learningTransitionName("lesson", "правопис-1", "surface")).toBe("learning-lesson-surface-правопис-1");
    expect(learningTransitionName("lesson", "a b/c", "surface")).toBe("learning-lesson-surface-a_b_c");
  });
});
