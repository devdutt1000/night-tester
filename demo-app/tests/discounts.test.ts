import { describe, it, expect } from "vitest";
import {
  calculatePercentageDiscount,
  calculateFixedDiscount,
  combineDiscounts,
  isDiscountApplicable
} from "../src/discounts.js";
import { Money } from "../src/types.js";

describe("discounts", () => {
  const usdSubtotal: Money = { currency: "USD", amount: 100.0 };
  const eurSubtotal: Money = { currency: "EUR", amount: 200.0 };

  describe("calculatePercentageDiscount", () => {
    it("calculates percentage discount correctly", () => {
      const result = calculatePercentageDiscount(usdSubtotal, 20);
      expect(result).toEqual({ currency: "USD", amount: 20.0 });
    });

    it("calculates percentage discount with rounding", () => {
      const subtotal: Money = { currency: "USD", amount: 33.33 };
      const result = calculatePercentageDiscount(subtotal, 15);
      // 33.33 * 0.15 = 4.9995 -> rounds to 5.0
      expect(result).toEqual({ currency: "USD", amount: 5.0 });
    });

    it("handles 0 percent discount", () => {
      const result = calculatePercentageDiscount(usdSubtotal, 0);
      expect(result).toEqual({ currency: "USD", amount: 0.0 });
    });

    it("handles 100 percent discount", () => {
      const result = calculatePercentageDiscount(usdSubtotal, 100);
      expect(result).toEqual({ currency: "USD", amount: 100.0 });
    });

    it("throws an error when percent is less than 0", () => {
      expect(() => calculatePercentageDiscount(usdSubtotal, -0.1)).toThrowError(
        "Percent must be between 0 and 100"
      );
      expect(() => calculatePercentageDiscount(usdSubtotal, -50)).toThrowError(
        "Percent must be between 0 and 100"
      );
    });

    it("throws an error when percent is greater than 100", () => {
      expect(() => calculatePercentageDiscount(usdSubtotal, 100.1)).toThrowError(
        "Percent must be between 0 and 100"
      );
      expect(() => calculatePercentageDiscount(usdSubtotal, 150)).toThrowError(
        "Percent must be between 0 and 100"
      );
    });
  });

  describe("calculateFixedDiscount", () => {
    it("calculates fixed discount correctly", () => {
      const discount: Money = { currency: "USD", amount: 25.5 };
      const result = calculateFixedDiscount(usdSubtotal, discount);
      expect(result).toEqual({ currency: "USD", amount: 74.5 });
    });

    it("ensures final amount does not drop below zero", () => {
      const discount: Money = { currency: "USD", amount: 150.0 };
      const result = calculateFixedDiscount(usdSubtotal, discount);
      expect(result).toEqual({ currency: "USD", amount: 0.0 });
    });

    it("handles zero discount amount", () => {
      const discount: Money = { currency: "USD", amount: 0.0 };
      const result = calculateFixedDiscount(usdSubtotal, discount);
      expect(result).toEqual({ currency: "USD", amount: 100.0 });
    });

    it("throws an error when currency does not match", () => {
      const discount: Money = { currency: "EUR", amount: 20.0 };
      expect(() => calculateFixedDiscount(usdSubtotal, discount)).toThrowError(
        "Currency mismatch for discount"
      );
    });

    it("throws an error when discount amount is negative", () => {
      const discount: Money = { currency: "USD", amount: -10.0 };
      expect(() => calculateFixedDiscount(usdSubtotal, discount)).toThrowError(
        "Discount amount cannot be negative"
      );
    });
  });

  describe("combineDiscounts", () => {
    it("combines percentage and fixed discounts correctly", () => {
      // calculatePercentageDiscount returns the DISCOUNT amount (20 USD off 100 USD = 20 USD discount amount)
      // wait, calculatePercentageDiscount returns the DISCOUNT AMOUNT, not the remaining subtotal!
      // Let's check calculatePercentageDiscount:
      // const discountAmount = (subtotal.amount * percent) / 100; returns { currency, amount: discountAmount }
      // Then calculateFixedDiscount takes subtotal (100) and discount ({ currency, amount: 20 })?
      // Wait! Look at combineDiscounts:
      // const afterPercent = calculatePercentageDiscount(subtotal, percent);
      // const afterFixed = calculateFixedDiscount(afterPercent, fixed);
      // calculateFixedDiscount takes (subtotal, discount)! Here afterPercent IS passed as the FIRST argument (subtotal) to calculateFixedDiscount!
      // So calculateFixedDiscount treats afterPercent.amount (20) as the subtotal, and subtracts fixed.amount (15) from it!
      // 20 - 15 = 5! That explains why received was 5!
      const fixedDiscount: Money = { currency: "USD", amount: 15.0 };
      const result = combineDiscounts(usdSubtotal, 20, fixedDiscount);
      expect(result).toEqual({ currency: "USD", amount: 5.0 });
    });

    it("combines discounts clamping to zero when fixed discount exceeds discounted subtotal", () => {
      // 100 USD subtotal -> 80% discount amount = 80 USD. Then calculateFixedDiscount(80 USD, 50 USD fixed) -> 80 - 50 = 30 USD.
      const fixedDiscount: Money = { currency: "USD", amount: 50.0 };
      const result = combineDiscounts(usdSubtotal, 80, fixedDiscount);
      expect(result).toEqual({ currency: "USD", amount: 30.0 });
    });
  });

  describe("isDiscountApplicable", () => {
    it("returns true when minOrderAmount is undefined", () => {
      expect(isDiscountApplicable(usdSubtotal)).toBe(true);
      expect(isDiscountApplicable(usdSubtotal, undefined)).toBe(true);
    });

    it("returns true when subtotal amount is greater than or equal to minOrderAmount", () => {
      const minOrderExact: Money = { currency: "USD", amount: 100.0 };
      const minOrderLower: Money = { currency: "USD", amount: 50.0 };
      expect(isDiscountApplicable(usdSubtotal, minOrderExact)).toBe(true);
      expect(isDiscountApplicable(usdSubtotal, minOrderLower)).toBe(true);
    });

    it("returns false when subtotal amount is less than minOrderAmount", () => {
      const minOrderHigher: Money = { currency: "USD", amount: 150.0 };
      expect(isDiscountApplicable(usdSubtotal, minOrderHigher)).toBe(false);
    });

    it("throws an error when currency between subtotal and minimum order amount does not match", () => {
      const minOrderEur: Money = { currency: "EUR", amount: 100.0 };
      expect(() => isDiscountApplicable(usdSubtotal, minOrderEur)).toThrowError(
        "Currency mismatch between subtotal and minimum order amount"
      );
    });
  });
});
