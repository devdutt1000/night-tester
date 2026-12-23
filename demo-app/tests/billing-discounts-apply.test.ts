import { describe, it, expect } from "vitest";
import {
  validateDiscountCode,
  computeDiscountedPrice,
  formatDiscountLabel,
} from "../src/billing-discounts-apply.js";

describe("billing-discounts-apply", () => {
  describe("validateDiscountCode", () => {
    it("should return true for valid discount codes", () => {
      expect(validateDiscountCode("ABC")).toBe(true);
      expect(validateDiscountCode("  SUMMER2024  ")).toBe(true);
      expect(validateDiscountCode(" 123 ")).toBe(true);
    });

    it("should throw an error for empty or short codes", () => {
      expect(() => validateDiscountCode("")).toThrow(
        "Discount code must be at least 3 characters"
      );
      expect(() => validateDiscountCode("   ")).toThrow(
        "Discount code must be at least 3 characters"
      );
      expect(() => validateDiscountCode("ab")).toThrow(
        "Discount code must be at least 3 characters"
      );
      expect(() => validateDiscountCode("  a ")).toThrow(
        "Discount code must be at least 3 characters"
      );
    });
  });

  describe("computeDiscountedPrice", () => {
    it("should compute correct discounted price", () => {
      expect(computeDiscountedPrice(1000, 20)).toBe(800);
      expect(computeDiscountedPrice(100, 0)).toBe(100);
      expect(computeDiscountedPrice(100, 100)).toBe(0);
      expect(computeDiscountedPrice(333, 15)).toBe(283);
    });

    it("should throw an error for negative price", () => {
      expect(() => computeDiscountedPrice(-1, 10)).toThrow(
        "Original price cannot be negative"
      );
    });

    it("should throw an error for invalid discount percentage", () => {
      expect(() => computeDiscountedPrice(1000, -1)).toThrow(
        "Discount percentage must be between 0 and 100"
      );
      expect(() => computeDiscountedPrice(1000, 101)).toThrow(
        "Discount percentage must be between 0 and 100"
      );
    });
  });

  describe("formatDiscountLabel", () => {
    it("should format discount label correctly", () => {
      expect(formatDiscountLabel("save20", 20)).toBe("Promo SAVE20 (20% off)");
      expect(formatDiscountLabel("  code  ", 50)).toBe("Promo   CODE   (50% off)");
    });

    it("should validate code when formatting label", () => {
      expect(() => formatDiscountLabel("ab", 10)).toThrow(
        "Discount code must be at least 3 characters"
      );
    });
  });
});
