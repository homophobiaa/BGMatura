// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CountUp, isCountableNumber } from "./count-up";

describe("CountUp", () => {
  it("keeps the real number as its text and passes the range to CSS", () => {
    const { container } = render(<CountUp value={1894} from={1890} trigger="scroll" />);
    const number = container.querySelector(".count-up");
    expect(number?.textContent).toBe("1894");
    expect(number?.getAttribute("data-trigger")).toBe("scroll");
    expect((number as HTMLElement).style.getPropertyValue("--count-from")).toBe("1890");
    expect((number as HTMLElement).style.getPropertyValue("--count-to")).toBe("1894");
  });

  it("never counts down, and shows other numbers as they are", () => {
    const { container, rerender } = render(<CountUp value={3} from={10} />);
    expect((container.querySelector(".count-up") as HTMLElement).style.getPropertyValue("--count-from")).toBe("3");
    rerender(<CountUp value={4.5} />);
    expect(container.querySelector(".count-up")).toBeNull();
    expect(container.textContent).toBe("4.5");
  });

  it("recognises whole numbers written as text", () => {
    expect(isCountableNumber("12")).toBe(true);
    expect(isCountableNumber("4,50")).toBe(false);
    expect(isCountableNumber("1 ч.")).toBe(false);
  });
});
