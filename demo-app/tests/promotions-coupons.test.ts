import { describe, it, expect } from "vitest";
import {
  validateCouponCode,
  applyCouponDiscount,
  checkCouponUsageLimit
} from "../src/promotions-coupons.js";
import { PromotionContext } from "../src/promotions-types.js";

describe("promotions-coupons", () => {
  const makeContext = (cartSubtotal: number): PromotionContext => ({
    cartSubtotal,
    items: [],
    customer: {
      customerId: "cust-1",
      tier: "regular",
      orderCount: 0,
      totalSpent: 0,
      tags: []
    },
    appliedPromotions: [],
    timestamp: "2026-12-23T00:00:00.000Z"
  });

  describe("validateCouponCode", () => {
    it("throws when code is empty", () => {
      expect(() => validateCouponCode("", ["SAVE10"])).toThrow(
        "Code and validCodes list are required"
      );
    });

    it("throws when validCodes is missing", () => {
      expect(() => validateCouponCode("SAVE10", undefined as unknown as string[])).toThrow(
        "Code and validCodes list are required"
      );
    });

    it("returns true for an exact match", () => {
      expect(validateCouponCode("SAVE10", ["SAVE10", "WELCOME"])).toBe(true);
    });

    it("trims whitespace and uppercases the code before matching", () => {
      expect(validateCouponCode("  save10 \t", ["SAVE10"])).toBe(true);
    });

    it("returns false for a code not in the list", () => {
      expect(validateCouponCode("BOGUS", ["SAVE10", "WELCOME"])).toBe(false);
    });

    it("returns false when the valid list is empty", () => {
      expect(validateCouponCode("SAVE10", [])).toBe(false);
    });

    it("returns false for a whitespace-only code", () => {
      expect(validateCouponCode("   ", ["SAVE10"])).toBe(false);
    });

    it("does not normalize entries in the valid list", () => {
      expect(validateCouponCode("save10", ["save10"])).toBe(false);
    });
  });

  describe("applyCouponDiscount", () => {
    const discountMap = { SAVE10: 10, HALF: 50, FREE: 0 };

    it("throws when context is missing", () => {
      expect(() =>
        applyCouponDiscount(undefined as unknown as PromotionContext, "SAVE10", discountMap)
      ).toThrow("Invalid parameters for coupon application");
    });

    it("throws when code is empty", () => {
      expect(() => applyCouponDiscount(makeContext(100), "", discountMap)).toThrow(
        "Invalid parameters for coupon application"
      );
    });

    it("throws when discountMap is missing", () => {
      expect(() =>
        applyCouponDiscount(makeContext(100), "SAVE10", undefined as unknown as Record<string, number>)
      ).toThrow("Invalid parameters for coupon application");
    });

    it("returns an invalid-coupon result when the code is not in the map", () => {
      expect(applyCouponDiscount(makeContext(100), "BOGUS", discountMap)).toEqual({
        promotionId: "coupon-invalid",
        discountAmount: 0,
        freeShipping: false,
        freeItemIds: [],
        message: "Invalid or expired coupon code"
      });
    });

    it("applies the percentage discount to the cart subtotal", () => {
      expect(applyCouponDiscount(makeContext(200), "SAVE10", discountMap)).toEqual({
        promotionId: "coupon-SAVE10",
        discountAmount: 20,
        freeShipping: false,
        freeItemIds: [],
        message: "Coupon SAVE10 applied for 10% off"
      });
    });

    it("normalizes whitespace and case before lookup", () => {
      const result = applyCouponDiscount(makeContext(200), "  half ", discountMap);
      expect(result.promotionId).toBe("coupon-HALF");
      expect(result.discountAmount).toBe(100);
      expect(result.message).toBe("Coupon HALF applied for 50% off");
    });

    it("does not match lowercase map keys because lookup is uppercased", () => {
      const result = applyCouponDiscount(makeContext(100), "save10", { save10: 10 });
      expect(result.promotionId).toBe("coupon-invalid");
    });

    it("applies a zero-percent coupon as a valid zero discount", () => {
      const result = applyCouponDiscount(makeContext(100), "FREE", discountMap);
      expect(result.promotionId).toBe("coupon-FREE");
      expect(result.discountAmount).toBe(0);
      expect(result.message).toBe("Coupon FREE applied for 0% off");
    });

    it("returns zero discount when the subtotal is zero", () => {
      const result = applyCouponDiscount(makeContext(0), "SAVE10", discountMap);
      expect(result.promotionId).toBe("coupon-SAVE10");
      expect(result.discountAmount).toBe(0);
    });

    it("computes a fractional discount amount", () => {
      const result = applyCouponDiscount(makeContext(19.99), "SAVE10", discountMap);
      expect(result.discountAmount).toBeCloseTo(1.999, 6);
    });
  });

  describe("checkCouponUsageLimit", () => {
    it("throws when usageCount is negative", () => {
      expect(() => checkCouponUsageLimit(-1, 10)).toThrow("Usage limits cannot be negative");
    });

    it("throws when maxLimit is negative", () => {
      expect(() => checkCouponUsageLimit(0, -1)).toThrow("Usage limits cannot be negative");
    });

    it("returns true when usage is below the limit", () => {
      expect(checkCouponUsageLimit(4, 5)).toBe(true);
    });

    it("returns true when no usage has occurred yet", () => {
      expect(checkCouponUsageLimit(0, 1)).toBe(true);
    });

    it("returns false when usage equals the limit", () => {
      expect(checkCouponUsageLimit(5, 5)).toBe(false);
    });

    it("returns false when usage exceeds the limit", () => {
      expect(checkCouponUsageLimit(6, 5)).toBe(false);
    });

    it("returns false when the limit is zero", () => {
      expect(checkCouponUsageLimit(0, 0)).toBe(false);
    });
  });
});
