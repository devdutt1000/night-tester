import { describe, it, expect } from "vitest";
import {
  evaluateReferralReward,
  validateReferralCodeFormat,
  calculateRefereeDiscount
} from "../src/promotions-referral.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-referral", () => {
  describe("evaluateReferralReward", () => {
    describe("parameter validation", () => {
      it("throws when referrerBonus is negative", () => {
        expect(() => evaluateReferralReward(true, -1)).toThrow("Referrer bonus cannot be negative");
      });

      it("throws for a negative bonus even when the referral is invalid", () => {
        expect(() => evaluateReferralReward(false, -0.01)).toThrow(
          "Referrer bonus cannot be negative"
        );
      });

      it("accepts a zero bonus without throwing", () => {
        expect(() => evaluateReferralReward(true, 0)).not.toThrow();
      });
    });

    describe("invalid referral", () => {
      it("returns referral-none when the referral is not valid", () => {
        const result: PromotionResult = evaluateReferralReward(false, 15);
        expect(result).toEqual({
          promotionId: "referral-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Referral is not valid"
        });
      });

      it("ignores the bonus amount when the referral is not valid", () => {
        const result = evaluateReferralReward(false, 0);
        expect(result.discountAmount).toBe(0);
        expect(result.promotionId).toBe("referral-none");
      });
    });

    describe("valid referral", () => {
      it("applies the referrer bonus as the discount amount", () => {
        const result: PromotionResult = evaluateReferralReward(true, 15);
        expect(result).toEqual({
          promotionId: "referral-bonus-applied",
          discountAmount: 15,
          freeShipping: false,
          freeItemIds: [],
          message: "Referral reward successfully applied"
        });
      });

      it("returns a zero discount when the bonus is zero", () => {
        const result = evaluateReferralReward(true, 0);
        expect(result.promotionId).toBe("referral-bonus-applied");
        expect(result.discountAmount).toBe(0);
      });

      it("keeps fractional bonus amounts unchanged", () => {
        const result = evaluateReferralReward(true, 7.25);
        expect(result.discountAmount).toBe(7.25);
      });

      it("never grants free shipping or free items", () => {
        const result = evaluateReferralReward(true, 10);
        expect(result.freeShipping).toBe(false);
        expect(result.freeItemIds).toEqual([]);
      });
    });
  });

  describe("validateReferralCodeFormat", () => {
    describe("rejects", () => {
      it("returns false for an empty string", () => {
        expect(validateReferralCodeFormat("")).toBe(false);
      });

      it("returns false for a whitespace-only code", () => {
        expect(validateReferralCodeFormat("      ")).toBe(false);
      });

      it("returns false when the trimmed code is shorter than 6 characters", () => {
        expect(validateReferralCodeFormat("ABC12")).toBe(false);
      });

      it("returns false when padding brings a short code under 6 characters after trimming", () => {
        expect(validateReferralCodeFormat("  ABC12  ")).toBe(false);
      });

      it("returns false for lowercase letters", () => {
        expect(validateReferralCodeFormat("abc123")).toBe(false);
      });

      it("returns false for mixed case", () => {
        expect(validateReferralCodeFormat("AbC123")).toBe(false);
      });

      it("returns false for punctuation", () => {
        expect(validateReferralCodeFormat("ABC-12")).toBe(false);
      });

      it("returns false for an embedded space", () => {
        expect(validateReferralCodeFormat("ABC 123")).toBe(false);
      });
    });

    describe("accepts", () => {
      it("returns true for exactly 6 uppercase alphanumeric characters", () => {
        expect(validateReferralCodeFormat("ABC123")).toBe(true);
      });

      it("returns true for a longer uppercase alphanumeric code", () => {
        expect(validateReferralCodeFormat("REFER2026XYZ")).toBe(true);
      });

      it("returns true for digits only", () => {
        expect(validateReferralCodeFormat("123456")).toBe(true);
      });

      it("trims surrounding whitespace before validating", () => {
        expect(validateReferralCodeFormat("  ABC123  ")).toBe(true);
      });
    });
  });

  describe("calculateRefereeDiscount", () => {
    describe("parameter validation", () => {
      it("throws when basePrice is negative", () => {
        expect(() => calculateRefereeDiscount(-1, 10)).toThrow("Invalid price or discount percentage");
      });

      it("throws when referralDiscountPercent is negative", () => {
        expect(() => calculateRefereeDiscount(100, -5)).toThrow("Invalid price or discount percentage");
      });

      it("throws when both values are negative", () => {
        expect(() => calculateRefereeDiscount(-100, -5)).toThrow("Invalid price or discount percentage");
      });
    });

    describe("calculation", () => {
      it("computes the percentage of the base price", () => {
        expect(calculateRefereeDiscount(200, 10)).toBe(20);
      });

      it("returns zero when the base price is zero", () => {
        expect(calculateRefereeDiscount(0, 25)).toBe(0);
      });

      it("returns zero when the percent is zero", () => {
        expect(calculateRefereeDiscount(100, 0)).toBe(0);
      });

      it("handles fractional percentages", () => {
        expect(calculateRefereeDiscount(80, 12.5)).toBe(10);
      });

      it("handles fractional prices", () => {
        expect(calculateRefereeDiscount(19.99, 15)).toBeCloseTo(2.9985, 4);
      });

      it("allows a percent above 100 without throwing", () => {
        expect(calculateRefereeDiscount(50, 200)).toBe(100);
      });
    });
  });
});
