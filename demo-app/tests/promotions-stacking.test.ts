import { describe, it, expect } from "vitest";
import {
  evaluateStackingRules,
  calculateTotalDiscount,
  validateExclusivePromotion
} from "../src/promotions-stacking.js";
import { PromotionResult } from "../src/promotions-types.js";

function makeResult(overrides: Partial<PromotionResult> = {}): PromotionResult {
  return {
    promotionId: "promo",
    discountAmount: 0,
    freeShipping: false,
    freeItemIds: [],
    message: "",
    ...overrides
  };
}

describe("promotions-stacking", () => {
  describe("evaluateStackingRules", () => {
    it("throws when appliedResults is null", () => {
      expect(() =>
        evaluateStackingRules(null as unknown as PromotionResult[], makeResult(), true)
      ).toThrow("Invalid stacking parameters");
    });

    it("throws when appliedResults is undefined", () => {
      expect(() =>
        evaluateStackingRules(undefined as unknown as PromotionResult[], makeResult(), true)
      ).toThrow("Invalid stacking parameters");
    });

    it("throws when newResult is null", () => {
      expect(() =>
        evaluateStackingRules([], null as unknown as PromotionResult, true)
      ).toThrow("Invalid stacking parameters");
    });

    it("throws when newResult is undefined", () => {
      expect(() =>
        evaluateStackingRules([], undefined as unknown as PromotionResult, true)
      ).toThrow("Invalid stacking parameters");
    });

    it("adds the new result to an empty list when multiple are allowed", () => {
      const next = makeResult({ promotionId: "a" });
      expect(evaluateStackingRules([], next, true)).toEqual([next]);
    });

    it("adds the new result to an empty list when multiple are not allowed", () => {
      const next = makeResult({ promotionId: "a" });
      expect(evaluateStackingRules([], next, false)).toEqual([next]);
    });

    it("appends the new result after existing ones when multiple are allowed", () => {
      const first = makeResult({ promotionId: "first" });
      const second = makeResult({ promotionId: "second" });
      expect(evaluateStackingRules([first], second, true)).toEqual([first, second]);
    });

    it("returns the existing array unchanged when multiple are not allowed and results exist", () => {
      const first = makeResult({ promotionId: "first" });
      const second = makeResult({ promotionId: "second" });
      const applied = [first];
      const out = evaluateStackingRules(applied, second, false);
      expect(out).toBe(applied);
      expect(out).toEqual([first]);
    });

    it("returns the existing array when the promotion id is already applied", () => {
      const first = makeResult({ promotionId: "dup", discountAmount: 5 });
      const again = makeResult({ promotionId: "dup", discountAmount: 9 });
      const applied = [first];
      const out = evaluateStackingRules(applied, again, true);
      expect(out).toBe(applied);
      expect(out).toEqual([first]);
    });

    it("returns the existing array when the duplicate id is not the first entry", () => {
      const a = makeResult({ promotionId: "a" });
      const b = makeResult({ promotionId: "b" });
      const applied = [a, b];
      const out = evaluateStackingRules(applied, makeResult({ promotionId: "b" }), true);
      expect(out).toBe(applied);
    });

    it("returns a new array instance when the result is appended", () => {
      const applied = [makeResult({ promotionId: "a" })];
      const out = evaluateStackingRules(applied, makeResult({ promotionId: "b" }), true);
      expect(out).not.toBe(applied);
      expect(applied).toHaveLength(1);
    });

    it("does not mutate the input array when appending", () => {
      const a = makeResult({ promotionId: "a" });
      const applied = [a];
      evaluateStackingRules(applied, makeResult({ promotionId: "b" }), true);
      expect(applied).toEqual([a]);
    });

    it("matches duplicates by promotionId only, not by other fields", () => {
      const applied = [makeResult({ promotionId: "x", discountAmount: 1, message: "one" })];
      const out = evaluateStackingRules(
        applied,
        makeResult({ promotionId: "y", discountAmount: 1, message: "one" }),
        true
      );
      expect(out).toHaveLength(2);
    });
  });

  describe("calculateTotalDiscount", () => {
    it("throws when results is null", () => {
      expect(() =>
        calculateTotalDiscount(null as unknown as PromotionResult[])
      ).toThrow("Results array required");
    });

    it("throws when results is undefined", () => {
      expect(() =>
        calculateTotalDiscount(undefined as unknown as PromotionResult[])
      ).toThrow("Results array required");
    });

    it("returns 0 for an empty array", () => {
      expect(calculateTotalDiscount([])).toBe(0);
    });

    it("returns the discountAmount for a single result", () => {
      expect(calculateTotalDiscount([makeResult({ discountAmount: 12 })])).toBe(12);
    });

    it("sums discountAmount across all results", () => {
      const results = [
        makeResult({ discountAmount: 10 }),
        makeResult({ discountAmount: 2.5 }),
        makeResult({ discountAmount: 7 })
      ];
      expect(calculateTotalDiscount(results)).toBe(19.5);
    });

    it("counts zero-value discounts as zero", () => {
      const results = [makeResult({ discountAmount: 0 }), makeResult({ discountAmount: 0 })];
      expect(calculateTotalDiscount(results)).toBe(0);
    });

    it("does not reorder or mutate the input array", () => {
      const results = [makeResult({ discountAmount: 3 }), makeResult({ discountAmount: 4 })];
      const snapshot = [...results];
      calculateTotalDiscount(results);
      expect(results).toEqual(snapshot);
    });
  });

  describe("validateExclusivePromotion", () => {
    it("throws when appliedResults is null", () => {
      expect(() =>
        validateExclusivePromotion(null as unknown as PromotionResult[], false)
      ).toThrow("Applied results required");
    });

    it("throws when appliedResults is undefined", () => {
      expect(() =>
        validateExclusivePromotion(undefined as unknown as PromotionResult[], true)
      ).toThrow("Applied results required");
    });

    it("returns true for an empty list with a non-exclusive new promotion", () => {
      expect(validateExclusivePromotion([], false)).toBe(true);
    });

    it("returns true for an empty list with an exclusive new promotion", () => {
      expect(validateExclusivePromotion([], true)).toBe(true);
    });

    it("returns true for non-exclusive applied promotions with a non-exclusive new one", () => {
      const applied = [makeResult({ promotionId: "summer-sale" })];
      expect(validateExclusivePromotion(applied, false)).toBe(true);
    });

    it("returns false when a new exclusive promotion is added to existing results", () => {
      const applied = [makeResult({ promotionId: "summer-sale" })];
      expect(validateExclusivePromotion(applied, true)).toBe(false);
    });

    it("returns false when an applied promotion id contains 'exclusive'", () => {
      const applied = [makeResult({ promotionId: "exclusive-vip" })];
      expect(validateExclusivePromotion(applied, false)).toBe(false);
    });

    it("detects 'exclusive' anywhere in an applied promotion id", () => {
      const applied = [
        makeResult({ promotionId: "spring" }),
        makeResult({ promotionId: "spring-exclusive-2026" })
      ];
      expect(validateExclusivePromotion(applied, false)).toBe(false);
    });

    it("is case-sensitive about 'exclusive' in applied promotion ids", () => {
      const applied = [makeResult({ promotionId: "EXCLUSIVE-vip" })];
      expect(validateExclusivePromotion(applied, false)).toBe(true);
    });
  });
});
