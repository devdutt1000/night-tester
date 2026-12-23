import { describe, it, expect } from "vitest";
import {
  evaluateUsageLimitCap,
  validateUsageCapThreshold,
  calculateRemainingCap,
} from "../src/promotions-usage-cap.js";
import type { PromotionResult } from "../src/promotions-types.js";

function makeResult(overrides: Partial<PromotionResult> = {}): PromotionResult {
  return {
    promotionId: "promo-1",
    discountAmount: 10,
    freeShipping: false,
    freeItemIds: [],
    message: "Base promo",
    ...overrides,
  };
}

describe("evaluateUsageLimitCap", () => {
  it("throws when results is falsy", () => {
    expect(() =>
      evaluateUsageLimitCap(null as unknown as PromotionResult[], 10)
    ).toThrow("Invalid usage limit parameters");
  });

  it("throws when maxCap is negative", () => {
    expect(() => evaluateUsageLimitCap([makeResult()], -1)).toThrow(
      "Invalid usage limit parameters"
    );
  });

  it("returns an empty array unchanged when total discount is zero and cap is zero", () => {
    const results: PromotionResult[] = [];
    expect(evaluateUsageLimitCap(results, 0)).toBe(results);
  });

  it("returns the same array reference when total equals the cap exactly", () => {
    const results = [makeResult({ discountAmount: 40 }), makeResult({ promotionId: "promo-2", discountAmount: 60 })];
    const out = evaluateUsageLimitCap(results, 100);
    expect(out).toBe(results);
    expect(out[0].message).toBe("Base promo");
  });

  it("returns the same array reference when total is below the cap", () => {
    const results = [makeResult({ discountAmount: 5 })];
    expect(evaluateUsageLimitCap(results, 50)).toBe(results);
  });

  it("scales discounts proportionally when total exceeds the cap", () => {
    const results = [
      makeResult({ promotionId: "a", discountAmount: 100 }),
      makeResult({ promotionId: "b", discountAmount: 50 }),
    ];
    const out = evaluateUsageLimitCap(results, 75);
    expect(out).toHaveLength(2);
    expect(out[0].discountAmount).toBeCloseTo(50);
    expect(out[1].discountAmount).toBeCloseTo(25);
    const sum = out.reduce((s, r) => s + r.discountAmount, 0);
    expect(sum).toBeCloseTo(75);
  });

  it("appends ' (Capped)' to each message when capping applies", () => {
    const results = [makeResult({ message: "Summer" }), makeResult({ promotionId: "b", message: "Winter", discountAmount: 30 })];
    const out = evaluateUsageLimitCap(results, 10);
    expect(out[0].message).toBe("Summer (Capped)");
    expect(out[1].message).toBe("Winter (Capped)");
  });

  it("preserves promotionId, freeShipping and freeItemIds when capping", () => {
    const results = [
      makeResult({ promotionId: "ship", discountAmount: 20, freeShipping: true, freeItemIds: ["sku-1", "sku-2"] }),
      makeResult({ promotionId: "other", discountAmount: 20 }),
    ];
    const out = evaluateUsageLimitCap(results, 10);
    expect(out[0].promotionId).toBe("ship");
    expect(out[0].freeShipping).toBe(true);
    expect(out[0].freeItemIds).toEqual(["sku-1", "sku-2"]);
    expect(out[1].promotionId).toBe("other");
    expect(out[1].freeShipping).toBe(false);
  });

  it("does not mutate the input results", () => {
    const results = [makeResult({ discountAmount: 100, message: "Orig" })];
    const snapshot = JSON.parse(JSON.stringify(results));
    evaluateUsageLimitCap(results, 10);
    expect(results).toEqual(snapshot);
  });

  it("returns a new array of new objects when capping", () => {
    const results = [makeResult({ discountAmount: 100 })];
    const out = evaluateUsageLimitCap(results, 10);
    expect(out).not.toBe(results);
    expect(out[0]).not.toBe(results[0]);
  });

  it("caps every discount to zero when maxCap is zero and discounts are positive", () => {
    const results = [makeResult({ discountAmount: 15 }), makeResult({ promotionId: "b", discountAmount: 5 })];
    const out = evaluateUsageLimitCap(results, 0);
    expect(out[0].discountAmount).toBe(0);
    expect(out[1].discountAmount).toBe(0);
    expect(out[0].message).toBe("Base promo (Capped)");
  });

  it("returns an empty array for empty results when cap is positive", () => {
    const results: PromotionResult[] = [];
    const out = evaluateUsageLimitCap(results, 25);
    expect(out).toBe(results);
    expect(out).toEqual([]);
  });
});

describe("validateUsageCapThreshold", () => {
  it("throws when currentUsage is negative", () => {
    expect(() => validateUsageCapThreshold(-1, 10)).toThrow(
      "Usage values cannot be negative"
    );
  });

  it("throws when maxLimit is negative", () => {
    expect(() => validateUsageCapThreshold(5, -1)).toThrow(
      "Usage values cannot be negative"
    );
  });

  it("throws when both values are negative", () => {
    expect(() => validateUsageCapThreshold(-2, -3)).toThrow(
      "Usage values cannot be negative"
    );
  });

  it("returns true when usage is below the limit", () => {
    expect(validateUsageCapThreshold(3, 10)).toBe(true);
  });

  it("returns false when usage equals the limit", () => {
    expect(validateUsageCapThreshold(10, 10)).toBe(false);
  });

  it("returns false when usage exceeds the limit", () => {
    expect(validateUsageCapThreshold(11, 10)).toBe(false);
  });

  it("returns false when both usage and limit are zero", () => {
    expect(validateUsageCapThreshold(0, 0)).toBe(false);
  });

  it("returns true when usage is zero and limit is positive", () => {
    expect(validateUsageCapThreshold(0, 1)).toBe(true);
  });
});

describe("calculateRemainingCap", () => {
  it("throws when currentUsage is negative", () => {
    expect(() => calculateRemainingCap(-1, 10)).toThrow("Invalid usage values");
  });

  it("throws when maxLimit is negative", () => {
    expect(() => calculateRemainingCap(1, -10)).toThrow("Invalid usage values");
  });

  it("returns the difference when usage is below the limit", () => {
    expect(calculateRemainingCap(3, 10)).toBe(7);
  });

  it("returns zero when usage equals the limit", () => {
    expect(calculateRemainingCap(10, 10)).toBe(0);
  });

  it("clamps to zero when usage exceeds the limit", () => {
    expect(calculateRemainingCap(15, 10)).toBe(0);
  });

  it("returns zero when both usage and limit are zero", () => {
    expect(calculateRemainingCap(0, 0)).toBe(0);
  });

  it("returns the full limit when usage is zero", () => {
    expect(calculateRemainingCap(0, 42)).toBe(42);
  });
});
