import { describe, it, expect } from "vitest";
import {
  evaluateMinimumOrderSubtotal,
  validateMinimumRequirement,
  calculateMinimumGap
} from "../src/promotions-min-subtotal.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-min-subtotal", () => {
  const makeResult = (overrides: Partial<PromotionResult> = {}): PromotionResult => ({
    promotionId: "promo-1",
    discountAmount: 10,
    freeShipping: false,
    freeItemIds: [],
    message: "Applied",
    ...overrides
  });

  describe("evaluateMinimumOrderSubtotal", () => {
    it("throws when subtotal is negative", () => {
      expect(() => evaluateMinimumOrderSubtotal(-1, 50, makeResult())).toThrow(
        "Invalid minimum order subtotal parameters"
      );
    });

    it("throws when absoluteMinimum is negative", () => {
      expect(() => evaluateMinimumOrderSubtotal(100, -1, makeResult())).toThrow(
        "Invalid minimum order subtotal parameters"
      );
    });

    it("throws when result is undefined", () => {
      expect(() =>
        evaluateMinimumOrderSubtotal(100, 50, undefined as unknown as PromotionResult)
      ).toThrow("Invalid minimum order subtotal parameters");
    });

    it("throws when result is null", () => {
      expect(() =>
        evaluateMinimumOrderSubtotal(100, 50, null as unknown as PromotionResult)
      ).toThrow("Invalid minimum order subtotal parameters");
    });

    it("returns a failed result when subtotal is below the absolute minimum", () => {
      const out = evaluateMinimumOrderSubtotal(30, 50, makeResult());
      expect(out).toEqual({
        promotionId: "min-subtotal-failed",
        discountAmount: 0,
        freeShipping: false,
        freeItemIds: [],
        message: "Cart subtotal does not meet absolute minimum required"
      });
    });

    it("returns the original result object when subtotal equals the minimum", () => {
      const result = makeResult();
      expect(evaluateMinimumOrderSubtotal(50, 50, result)).toBe(result);
    });

    it("returns the original result object when subtotal is above the minimum", () => {
      const result = makeResult({ freeShipping: true, freeItemIds: ["item-9"] });
      expect(evaluateMinimumOrderSubtotal(120, 50, result)).toBe(result);
    });

    it("returns the original result when the minimum is zero and subtotal is zero", () => {
      const result = makeResult();
      expect(evaluateMinimumOrderSubtotal(0, 0, result)).toBe(result);
    });

    it("returns a failed result when subtotal is zero and minimum is positive", () => {
      const out = evaluateMinimumOrderSubtotal(0, 1, makeResult());
      expect(out.promotionId).toBe("min-subtotal-failed");
      expect(out.discountAmount).toBe(0);
    });
  });

  describe("validateMinimumRequirement", () => {
    it("throws when subtotal is negative", () => {
      expect(() => validateMinimumRequirement(-5, 10)).toThrow("Invalid amounts");
    });

    it("throws when minimum is negative", () => {
      expect(() => validateMinimumRequirement(10, -5)).toThrow("Invalid amounts");
    });

    it("returns true when subtotal exceeds minimum", () => {
      expect(validateMinimumRequirement(100, 50)).toBe(true);
    });

    it("returns true when subtotal equals minimum (inclusive boundary)", () => {
      expect(validateMinimumRequirement(50, 50)).toBe(true);
    });

    it("returns false when subtotal is below minimum", () => {
      expect(validateMinimumRequirement(49.99, 50)).toBe(false);
    });

    it("returns true when both subtotal and minimum are zero", () => {
      expect(validateMinimumRequirement(0, 0)).toBe(true);
    });

    it("returns false when subtotal is zero and minimum is positive", () => {
      expect(validateMinimumRequirement(0, 1)).toBe(false);
    });
  });

  describe("calculateMinimumGap", () => {
    it("throws when subtotal is negative", () => {
      expect(() => calculateMinimumGap(-1, 10)).toThrow("Invalid amounts");
    });

    it("throws when minimum is negative", () => {
      expect(() => calculateMinimumGap(10, -1)).toThrow("Invalid amounts");
    });

    it("returns the difference when subtotal is below minimum", () => {
      expect(calculateMinimumGap(30, 50)).toBe(20);
    });

    it("returns zero when subtotal equals minimum", () => {
      expect(calculateMinimumGap(50, 50)).toBe(0);
    });

    it("returns zero (not negative) when subtotal exceeds minimum", () => {
      expect(calculateMinimumGap(80, 50)).toBe(0);
    });

    it("returns the full minimum when subtotal is zero", () => {
      expect(calculateMinimumGap(0, 25)).toBe(25);
    });

    it("returns zero when both subtotal and minimum are zero", () => {
      expect(calculateMinimumGap(0, 0)).toBe(0);
    });
  });
});
