import { describe, it, expect } from "vitest";
import {
  evaluateCombinationLimit,
  validatePromotionLimit,
  calculateExcessPromotionsCount
} from "../src/promotions-combination-limit.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-combination-limit", () => {
  const makeResult = (promotionId: string, discountAmount: number): PromotionResult => ({
    promotionId,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `promo ${promotionId}`
  });

  describe("evaluateCombinationLimit", () => {
    it("throws when results is undefined", () => {
      expect(() =>
        evaluateCombinationLimit(undefined as unknown as PromotionResult[], 2)
      ).toThrow("Invalid combination limit parameters");
    });

    it("throws when results is null", () => {
      expect(() =>
        evaluateCombinationLimit(null as unknown as PromotionResult[], 2)
      ).toThrow("Invalid combination limit parameters");
    });

    it("throws when maxPromotionsAllowed is negative", () => {
      expect(() => evaluateCombinationLimit([makeResult("a", 5)], -1)).toThrow(
        "Invalid combination limit parameters"
      );
    });

    it("returns the same array reference when count is below the limit", () => {
      const results = [makeResult("a", 5)];
      expect(evaluateCombinationLimit(results, 3)).toBe(results);
    });

    it("returns the same array reference when count equals the limit", () => {
      const results = [makeResult("a", 5), makeResult("b", 3)];
      expect(evaluateCombinationLimit(results, 2)).toBe(results);
    });

    it("returns an empty array for empty results with a zero limit", () => {
      expect(evaluateCombinationLimit([], 0)).toEqual([]);
    });

    it("returns an empty array when the limit is zero and results exist", () => {
      expect(evaluateCombinationLimit([makeResult("a", 5)], 0)).toEqual([]);
    });

    it("keeps the highest discounts when results exceed the limit", () => {
      const results = [
        makeResult("low", 1),
        makeResult("high", 10),
        makeResult("mid", 5)
      ];
      const out = evaluateCombinationLimit(results, 2);
      expect(out.map((r) => r.promotionId)).toEqual(["high", "mid"]);
    });

    it("sorts discounts in descending order", () => {
      const results = [makeResult("a", 2), makeResult("b", 9), makeResult("c", 4)];
      const out = evaluateCombinationLimit(results, 3);
      // count equals limit, so input order is returned unchanged
      expect(out).toBe(results);

      const trimmed = evaluateCombinationLimit(results, 2);
      expect(trimmed.map((r) => r.discountAmount)).toEqual([9, 4]);
    });

    it("does not mutate the input array when trimming", () => {
      const results = [makeResult("a", 1), makeResult("b", 3), makeResult("c", 2)];
      const snapshot = results.map((r) => r.promotionId);
      evaluateCombinationLimit(results, 1);
      expect(results.map((r) => r.promotionId)).toEqual(snapshot);
    });

    it("returns a new array (not the input) when trimming", () => {
      const results = [makeResult("a", 1), makeResult("b", 3)];
      const out = evaluateCombinationLimit(results, 1);
      expect(out).not.toBe(results);
      expect(out).toHaveLength(1);
    });

    it("returns the same result objects (no cloning) when trimming", () => {
      const top = makeResult("top", 8);
      const results = [makeResult("a", 1), top];
      const out = evaluateCombinationLimit(results, 1);
      expect(out[0]).toBe(top);
    });

    it("keeps promotions with equal discounts in a stable order", () => {
      const results = [
        makeResult("first", 5),
        makeResult("second", 5),
        makeResult("third", 5)
      ];
      const out = evaluateCombinationLimit(results, 2);
      expect(out.map((r) => r.promotionId)).toEqual(["first", "second"]);
    });

    it("handles zero discount amounts", () => {
      const results = [makeResult("zero", 0), makeResult("paid", 3)];
      const out = evaluateCombinationLimit(results, 1);
      expect(out.map((r) => r.promotionId)).toEqual(["paid"]);
    });
  });

  describe("validatePromotionLimit", () => {
    it("throws when currentCount is negative", () => {
      expect(() => validatePromotionLimit(-1, 3)).toThrow("Invalid counts");
    });

    it("throws when maxLimit is negative", () => {
      expect(() => validatePromotionLimit(1, -1)).toThrow("Invalid counts");
    });

    it("returns true when currentCount is below maxLimit", () => {
      expect(validatePromotionLimit(1, 3)).toBe(true);
    });

    it("returns true when currentCount equals maxLimit", () => {
      expect(validatePromotionLimit(3, 3)).toBe(true);
    });

    it("returns false when currentCount exceeds maxLimit", () => {
      expect(validatePromotionLimit(4, 3)).toBe(false);
    });

    it("returns true for zero count with zero limit", () => {
      expect(validatePromotionLimit(0, 0)).toBe(true);
    });

    it("returns false for any positive count with zero limit", () => {
      expect(validatePromotionLimit(1, 0)).toBe(false);
    });
  });

  describe("calculateExcessPromotionsCount", () => {
    it("throws when currentCount is negative", () => {
      expect(() => calculateExcessPromotionsCount(-1, 3)).toThrow("Invalid counts");
    });

    it("throws when maxLimit is negative", () => {
      expect(() => calculateExcessPromotionsCount(2, -1)).toThrow("Invalid counts");
    });

    it("returns zero when currentCount is below maxLimit", () => {
      expect(calculateExcessPromotionsCount(1, 3)).toBe(0);
    });

    it("returns zero when currentCount equals maxLimit", () => {
      expect(calculateExcessPromotionsCount(3, 3)).toBe(0);
    });

    it("returns the difference when currentCount exceeds maxLimit", () => {
      expect(calculateExcessPromotionsCount(7, 3)).toBe(4);
    });

    it("returns zero for zero count with zero limit", () => {
      expect(calculateExcessPromotionsCount(0, 0)).toBe(0);
    });

    it("returns the full count when limit is zero", () => {
      expect(calculateExcessPromotionsCount(5, 0)).toBe(5);
    });
  });
});
