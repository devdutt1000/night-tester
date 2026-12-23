import { describe, it, expect } from "vitest";
import {
  evaluateFreeShipping,
  calculateShippingFeeRemaining,
  validateShippingDestination
} from "../src/promotions-shipping.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-shipping", () => {
  describe("evaluateFreeShipping", () => {
    it("throws when subtotal is negative", () => {
      expect(() => evaluateFreeShipping(-1, 50, false)).toThrow(
        "Subtotal and threshold cannot be negative"
      );
    });

    it("throws when threshold is negative", () => {
      expect(() => evaluateFreeShipping(100, -1, false)).toThrow(
        "Subtotal and threshold cannot be negative"
      );
    });

    it("throws when both subtotal and threshold are negative", () => {
      expect(() => evaluateFreeShipping(-5, -10, true)).toThrow(
        "Subtotal and threshold cannot be negative"
      );
    });

    it("grants free shipping when subtotal exceeds threshold", () => {
      const out: PromotionResult = evaluateFreeShipping(120, 50, false);
      expect(out).toEqual({
        promotionId: "free-shipping-applied",
        discountAmount: 0,
        freeShipping: true,
        freeItemIds: [],
        message: "Free shipping granted"
      });
    });

    it("grants free shipping when subtotal equals threshold (inclusive boundary)", () => {
      const out = evaluateFreeShipping(50, 50, false);
      expect(out.freeShipping).toBe(true);
      expect(out.promotionId).toBe("free-shipping-applied");
    });

    it("denies free shipping when subtotal is below threshold for a non-VIP", () => {
      const out = evaluateFreeShipping(49.99, 50, false);
      expect(out).toEqual({
        promotionId: "shipping-none",
        discountAmount: 0,
        freeShipping: false,
        freeItemIds: [],
        message: "Subtotal below free shipping threshold"
      });
    });

    it("grants free shipping to a VIP even when subtotal is below threshold", () => {
      const out = evaluateFreeShipping(1, 50, true);
      expect(out.freeShipping).toBe(true);
      expect(out.promotionId).toBe("free-shipping-applied");
      expect(out.message).toBe("Free shipping granted");
    });

    it("grants free shipping to a VIP with zero subtotal", () => {
      const out = evaluateFreeShipping(0, 100, true);
      expect(out.freeShipping).toBe(true);
    });

    it("grants free shipping when subtotal and threshold are both zero", () => {
      const out = evaluateFreeShipping(0, 0, false);
      expect(out.freeShipping).toBe(true);
      expect(out.promotionId).toBe("free-shipping-applied");
    });

    it("denies free shipping when subtotal is zero and threshold is positive", () => {
      const out = evaluateFreeShipping(0, 1, false);
      expect(out.freeShipping).toBe(false);
      expect(out.promotionId).toBe("shipping-none");
    });

    it("always returns zero discount and no free items", () => {
      const cases: Array<[number, number, boolean]> = [
        [200, 50, false],
        [10, 50, false],
        [10, 50, true]
      ];
      for (const [subtotal, threshold, isVip] of cases) {
        const out = evaluateFreeShipping(subtotal, threshold, isVip);
        expect(out.discountAmount).toBe(0);
        expect(out.freeItemIds).toEqual([]);
      }
    });
  });

  describe("calculateShippingFeeRemaining", () => {
    it("throws when subtotal is negative", () => {
      expect(() => calculateShippingFeeRemaining(-1, 50)).toThrow("Invalid values");
    });

    it("throws when threshold is negative", () => {
      expect(() => calculateShippingFeeRemaining(10, -1)).toThrow("Invalid values");
    });

    it("returns the difference when subtotal is below threshold", () => {
      expect(calculateShippingFeeRemaining(30, 50)).toBe(20);
    });

    it("returns zero when subtotal equals threshold", () => {
      expect(calculateShippingFeeRemaining(50, 50)).toBe(0);
    });

    it("returns zero (not negative) when subtotal exceeds threshold", () => {
      expect(calculateShippingFeeRemaining(80, 50)).toBe(0);
    });

    it("returns the full threshold when subtotal is zero", () => {
      expect(calculateShippingFeeRemaining(0, 25)).toBe(25);
    });

    it("returns zero when both subtotal and threshold are zero", () => {
      expect(calculateShippingFeeRemaining(0, 0)).toBe(0);
    });

    it("handles fractional amounts", () => {
      expect(calculateShippingFeeRemaining(49.5, 50)).toBeCloseTo(0.5, 10);
    });
  });

  describe("validateShippingDestination", () => {
    it("throws when countryCode is an empty string", () => {
      expect(() => validateShippingDestination("", ["US"])).toThrow(
        "Country parameters required"
      );
    });

    it("throws when allowedCountries is null", () => {
      expect(() =>
        validateShippingDestination("US", null as unknown as string[])
      ).toThrow("Country parameters required");
    });

    it("throws when allowedCountries is undefined", () => {
      expect(() =>
        validateShippingDestination("US", undefined as unknown as string[])
      ).toThrow("Country parameters required");
    });

    it("returns true when the country code is in the allowed list", () => {
      expect(validateShippingDestination("US", ["US", "CA"])).toBe(true);
    });

    it("returns false when the country code is not in the allowed list", () => {
      expect(validateShippingDestination("FR", ["US", "CA"])).toBe(false);
    });

    it("returns false when the allowed list is empty", () => {
      expect(validateShippingDestination("US", [])).toBe(false);
    });

    it("normalizes lowercase country codes to uppercase before matching", () => {
      expect(validateShippingDestination("us", ["US"])).toBe(true);
    });

    it("trims surrounding whitespace from the country code", () => {
      expect(validateShippingDestination("  ca  ", ["CA"])).toBe(true);
    });

    it("returns false when the country code is only whitespace", () => {
      expect(validateShippingDestination("   ", ["US"])).toBe(false);
    });
  });
});
