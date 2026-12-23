import { describe, it, expect } from "vitest";
import {
  evaluateFlashSaleConcurrency,
  validateConcurrencyLimit,
  calculateConcurrencyAvailability
} from "../src/promotions-concurrency.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-concurrency", () => {
  const makeResult = (promotionId: string, discountAmount: number): PromotionResult => ({
    promotionId,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message: `promo ${promotionId}`
  });

  describe("evaluateFlashSaleConcurrency", () => {
    it("throws when activeFlashSalesCount is negative", () => {
      expect(() => evaluateFlashSaleConcurrency(-1, 3, makeResult("a", 5))).toThrow(
        "Invalid concurrency parameters"
      );
    });

    it("throws when maxConcurrent is negative", () => {
      expect(() => evaluateFlashSaleConcurrency(1, -1, makeResult("a", 5))).toThrow(
        "Invalid concurrency parameters"
      );
    });

    it("throws when result is null", () => {
      expect(() =>
        evaluateFlashSaleConcurrency(1, 3, null as unknown as PromotionResult)
      ).toThrow("Invalid concurrency parameters");
    });

    it("throws when result is undefined", () => {
      expect(() =>
        evaluateFlashSaleConcurrency(1, 3, undefined as unknown as PromotionResult)
      ).toThrow("Invalid concurrency parameters");
    });

    it("returns the same result reference when count is below the limit", () => {
      const result = makeResult("a", 5);
      expect(evaluateFlashSaleConcurrency(1, 3, result)).toBe(result);
    });

    it("returns the exceeded placeholder when count equals the limit", () => {
      const out = evaluateFlashSaleConcurrency(3, 3, makeResult("a", 5));
      expect(out).toEqual({
        promotionId: "flash-concurrency-exceeded",
        discountAmount: 0,
        freeShipping: false,
        freeItemIds: [],
        message: "Maximum concurrent flash sales reached"
      });
    });

    it("returns the exceeded placeholder when count exceeds the limit", () => {
      const out = evaluateFlashSaleConcurrency(5, 2, makeResult("a", 5));
      expect(out.promotionId).toBe("flash-concurrency-exceeded");
      expect(out.discountAmount).toBe(0);
    });

    it("returns the exceeded placeholder when both count and limit are zero", () => {
      const out = evaluateFlashSaleConcurrency(0, 0, makeResult("a", 5));
      expect(out.promotionId).toBe("flash-concurrency-exceeded");
    });

    it("returns the original result when limit is above zero and count is zero", () => {
      const result = makeResult("a", 5);
      expect(evaluateFlashSaleConcurrency(0, 1, result)).toBe(result);
    });

    it("does not return the input result when the limit is reached", () => {
      const result = makeResult("a", 5);
      const out = evaluateFlashSaleConcurrency(2, 2, result);
      expect(out).not.toBe(result);
    });
  });

  describe("validateConcurrencyLimit", () => {
    it("throws when currentCount is negative", () => {
      expect(() => validateConcurrencyLimit(-1, 3)).toThrow("Invalid concurrency values");
    });

    it("throws when limit is zero", () => {
      expect(() => validateConcurrencyLimit(0, 0)).toThrow("Invalid concurrency values");
    });

    it("throws when limit is negative", () => {
      expect(() => validateConcurrencyLimit(1, -2)).toThrow("Invalid concurrency values");
    });

    it("returns true when currentCount is below limit", () => {
      expect(validateConcurrencyLimit(1, 3)).toBe(true);
    });

    it("returns true for zero count with a positive limit", () => {
      expect(validateConcurrencyLimit(0, 1)).toBe(true);
    });

    it("returns false when currentCount equals limit", () => {
      expect(validateConcurrencyLimit(3, 3)).toBe(false);
    });

    it("returns false when currentCount exceeds limit", () => {
      expect(validateConcurrencyLimit(4, 3)).toBe(false);
    });
  });

  describe("calculateConcurrencyAvailability", () => {
    it("throws when currentCount is negative", () => {
      expect(() => calculateConcurrencyAvailability(-1, 3)).toThrow("Invalid concurrency values");
    });

    it("throws when limit is negative", () => {
      expect(() => calculateConcurrencyAvailability(1, -1)).toThrow("Invalid concurrency values");
    });

    it("returns zero for zero count with zero limit (zero limit is allowed here)", () => {
      expect(calculateConcurrencyAvailability(0, 0)).toBe(0);
    });

    it("returns the remaining slots when below the limit", () => {
      expect(calculateConcurrencyAvailability(1, 5)).toBe(4);
    });

    it("returns the full limit when current count is zero", () => {
      expect(calculateConcurrencyAvailability(0, 7)).toBe(7);
    });

    it("returns zero when current count equals the limit", () => {
      expect(calculateConcurrencyAvailability(3, 3)).toBe(0);
    });

    it("clamps to zero when current count exceeds the limit", () => {
      expect(calculateConcurrencyAvailability(10, 3)).toBe(0);
    });

    it("returns zero when limit is zero and count is positive", () => {
      expect(calculateConcurrencyAvailability(2, 0)).toBe(0);
    });
  });
});
