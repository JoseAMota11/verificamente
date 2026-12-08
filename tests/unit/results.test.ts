import { describe, expect, it } from "vitest";
import { formatPercent } from "../../src/components/results/status";

describe("formatPercent", () => {
  it("displays null as N/D, whole numbers as integers and others with one decimal", () => {
    expect(formatPercent(null)).toBe("N/D");
    expect(formatPercent(0)).toBe("0 %");
    expect(formatPercent(50)).toBe("50 %");
    expect(formatPercent(100 / 3)).toBe("33,3 %");
  });
});
