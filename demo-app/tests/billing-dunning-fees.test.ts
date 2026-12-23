import { describe, it, expect } from "vitest";
import { validateDunningThreshold, computeDunningFee, formatDunningSummary } from "../src/billing-dunning-fees.js";

describe("validateDunningThreshold", () => {
  it("should return true for thresholds >= 50", () => {
    expect(validateDunningThreshold(50)).toBe(true);
    expect(validateDunningThreshold(100)).toBe(true);
  });

  it("should throw an error for thresholds < 50", () => {
    expect(() => validateDunningThreshold(49)).toThrow("Dunning threshold must be at least 50 cents");
    expect(() => validateDunningThreshold(0)).toThrow("Dunning threshold must be at least 50 cents");
    expect(() => validateDunningThreshold(-1)).toThrow("Dunning threshold must be at least 50 cents");
  });
});

describe("computeDunningFee", () => {
  it("should return 0 for failed attempts <= 2", () => {
    expect(computeDunningFee(1, 100)).toBe(0);
    expect(computeDunningFee(2, 100)).toBe(0);
  });

  it("should compute fee correctly for failed attempts > 2", () => {
    expect(computeDunningFee(3, 100)).toBe(100);
    expect(computeDunningFee(4, 100)).toBe(200);
  });

  it("should throw an error for invalid parameters", () => {
    expect(() => computeDunningFee(0, 100)).toThrow("Invalid dunning fee parameters");
    expect(() => computeDunningFee(1, -1)).toThrow("Invalid dunning fee parameters");
  });
});

describe("formatDunningSummary", () => {
  it("should return the formatted string", () => {
    expect(formatDunningSummary(3, "active")).toBe("Dunning state: active after 3 failed attempts.");
    expect(formatDunningSummary(0, "pending")).toBe("Dunning state: pending after 0 failed attempts.");
  });
});
