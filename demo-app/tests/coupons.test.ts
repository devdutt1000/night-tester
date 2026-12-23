import { describe, it, expect } from "vitest";
import {
  validateCouponCode,
  computeCouponDiscount,
  parseCouponCodeString,
  getAvailableCouponsSummary
} from "../src/coupons.js";
import { Coupon, Money } from "../src/types.js";

describe("coupons", () => {
  const activeCouponPercent: Coupon = {
    code: "SUMMER20",
    active: true,
    discountPercent: 20
  };

  const activeCouponAmount: Coupon = {
    code: "SAVE10",
    active: true,
    discountAmount: { currency: "USD", amount: 10.0 }
  };

  const activeCouponMinOrder: Coupon = {
    code: "MIN50",
    active: true,
    discountPercent: 10,
    minOrderAmount: { currency: "USD", amount: 50.0 }
  };

  const inactiveCoupon: Coupon = {
    code: "OLD20",
    active: false,
    discountPercent: 20
  };

  const zeroDiscountCoupon: Coupon = {
    code: "ZEROCL",
    active: true
  };

  describe("validateCouponCode", () => {
    it("returns invalid when coupon does not exist (null/undefined)", () => {
      // @ts-ignore
      expect(validateCouponCode(null, { currency: "USD", amount: 100 })).toEqual({
        valid: false,
        reason: "Coupon does not exist"
      });
      // @ts-ignore
      expect(validateCouponCode(undefined, { currency: "USD", amount: 100 })).toEqual({
        valid: false,
        reason: "Coupon does not exist"
      });
    });

    it("returns invalid when coupon is inactive", () => {
      expect(validateCouponCode(inactiveCoupon, { currency: "USD", amount: 100 })).toEqual({
        valid: false,
        reason: "Coupon is inactive"
      });
    });

    it("throws an error when subtotal currency does not match minOrderAmount currency", () => {
      expect(() =>
        validateCouponCode(activeCouponMinOrder, { currency: "EUR", amount: 60.0 })
      ).toThrowError("Currency mismatch on coupon minimum order");
    });

    it("returns invalid when subtotal amount is below minOrderAmount", () => {
      expect(
        validateCouponCode(activeCouponMinOrder, { currency: "USD", amount: 40.0 })
      ).toEqual({
        valid: false,
        reason: "Subtotal is below minimum order amount for this coupon"
      });
    });

    it("returns valid when subtotal meets or exceeds minOrderAmount", () => {
      expect(
        validateCouponCode(activeCouponMinOrder, { currency: "USD", amount: 50.0 })
      ).toEqual({ valid: true });
      expect(
        validateCouponCode(activeCouponMinOrder, { currency: "USD", amount: 100.0 })
      ).toEqual({ valid: true });
    });

    it("returns valid for normal active coupon without minOrderAmount", () => {
      expect(
        validateCouponCode(activeCouponPercent, { currency: "USD", amount: 30.0 })
      ).toEqual({ valid: true });
    });
  });

  describe("computeCouponDiscount", () => {
    it("throws an error when coupon is invalid", () => {
      // @ts-ignore
      expect(() => computeCouponDiscount(null, { currency: "USD", amount: 100 })).toThrowError(
        "Invalid coupon: Coupon does not exist"
      );
      expect(() => computeCouponDiscount(inactiveCoupon, { currency: "USD", amount: 100 })).toThrowError(
        "Invalid coupon: Coupon is inactive"
      );
    });

    it("computes discount percent correctly and rounds to 2 decimals", () => {
      const discount = computeCouponDiscount(activeCouponPercent, { currency: "USD", amount: 99.99 });
      // 99.99 * 20 / 100 = 19.998 -> rounded to 20.00
      expect(discount).toEqual({ currency: "USD", amount: 20.00 });
    });

    it("computes discount amount correctly and respects min/max limits", () => {
      const discountExact = computeCouponDiscount(activeCouponAmount, { currency: "USD", amount: 15.0 });
      expect(discountExact).toEqual({ currency: "USD", amount: 10.0 });

      const discountCapped = computeCouponDiscount(activeCouponAmount, { currency: "USD", amount: 5.0 });
      // Math.min(5.0, 10.0) = 5.0
      expect(discountCapped).toEqual({ currency: "USD", amount: 5.0 });
    });

    it("throws an error when coupon discount amount currency does not match subtotal currency", () => {
      expect(() =>
        computeCouponDiscount(activeCouponAmount, { currency: "EUR", amount: 50.0 })
      ).toThrowError("Coupon discount currency mismatch");
    });

    it("returns zero discount when neither discountPercent nor discountAmount is defined", () => {
      const discount = computeCouponDiscount(zeroDiscountCoupon, { currency: "USD", amount: 100.0 });
      expect(discount).toEqual({ currency: "USD", amount: 0 });
    });
  });

  describe("parseCouponCodeString", () => {
    it("throws an error when codeStr is missing, null, undefined, or not a string", () => {
      // @ts-ignore
      expect(() => parseCouponCodeString(null)).toThrowError("Invalid coupon code input");
      // @ts-ignore
      expect(() => parseCouponCodeString(undefined)).toThrowError("Invalid coupon code input");
      // @ts-ignore
      expect(() => parseCouponCodeString(123)).toThrowError("Invalid coupon code input");
      expect(() => parseCouponCodeString("")).toThrowError("Invalid coupon code input");
    });

    it("throws an error when cleaned code length is less than 3 characters", () => {
      expect(() => parseCouponCodeString("ab")).toThrowError("Coupon code is too short");
      expect(() => parseCouponCodeString("   AB   ")).toThrowError("Coupon code is too short");
    });

    it("trims and upper-cases valid coupon code strings", () => {
      expect(parseCouponCodeString("  summer20  ")).toBe("SUMMER20");
      expect(parseCouponCodeString("abc")).toBe("ABC");
    });
  });

  describe("getAvailableCouponsSummary", () => {
    it("throws an error when coupons array is null or undefined", () => {
      // @ts-ignore
      expect(() => getAvailableCouponsSummary(null)).toThrowError("Coupons array required");
      // @ts-ignore
      expect(() => getAvailableCouponsSummary(undefined)).toThrowError("Coupons array required");
    });

    it("returns the count of active coupons in the array", () => {
      const coupons: Coupon[] = [
        activeCouponPercent,
        inactiveCoupon,
        activeCouponAmount,
        inactiveCoupon,
        zeroDiscountCoupon
      ];
      expect(getAvailableCouponsSummary(coupons)).toBe(3);
    });

    it("returns 0 when no coupons are active or array is empty", () => {
      expect(getAvailableCouponsSummary([])).toBe(0);
      expect(getAvailableCouponsSummary([inactiveCoupon, inactiveCoupon])).toBe(0);
    });
  });
});
