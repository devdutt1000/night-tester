import { describe, it, expect } from "vitest";
import {
  evaluateBundleDeal,
  validateBundleQuantities,
  calculatePartialBundleSavings
} from "../src/promotions-bundle.js";
import { CartItem } from "../src/promotions-types.js";

describe("promotions-bundle", () => {
  const makeItem = (
    productId: string,
    unitPrice: number,
    quantity: number
  ): CartItem => ({
    productId,
    categoryId: "cat-1",
    quantity,
    unitPrice,
    attributes: {}
  });

  describe("evaluateBundleDeal", () => {
    const config = { requiredIds: ["a", "b"], bundleDiscountPrice: 15 };

    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          evaluateBundleDeal(undefined as unknown as CartItem[], config)
        ).toThrow("Invalid items or bundle configuration");
      });

      it("throws when bundleConfig is missing", () => {
        expect(() =>
          evaluateBundleDeal([makeItem("a", 10, 1)], undefined as unknown as typeof config)
        ).toThrow("Invalid items or bundle configuration");
      });
    });

    describe("requirements not met", () => {
      it("returns bundle-none when a required product is absent", () => {
        expect(evaluateBundleDeal([makeItem("a", 10, 1)], config)).toEqual({
          promotionId: "bundle-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Bundle requirements not met"
        });
      });

      it("returns bundle-none for an empty items array", () => {
        const result = evaluateBundleDeal([], config);
        expect(result.promotionId).toBe("bundle-none");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("requirements met", () => {
      it("applies the discount as original total minus bundle price", () => {
        const items = [makeItem("a", 10, 1), makeItem("b", 10, 1)];
        const result = evaluateBundleDeal(items, config);
        expect(result).toEqual({
          promotionId: "bundle-deal-applied",
          discountAmount: 5,
          freeShipping: false,
          freeItemIds: [],
          message: "Bundle discount successfully applied"
        });
      });

      it("multiplies unit price by quantity when computing the original total", () => {
        const items = [makeItem("a", 10, 2), makeItem("b", 5, 3)];
        // original total = 20 + 15 = 35; 35 - 15 = 20
        expect(evaluateBundleDeal(items, config).discountAmount).toBe(20);
      });

      it("ignores cart items that are not part of the bundle", () => {
        const items = [makeItem("a", 10, 1), makeItem("b", 10, 1), makeItem("z", 999, 5)];
        expect(evaluateBundleDeal(items, config).discountAmount).toBe(5);
      });

      it("clamps discountAmount to 0 when bundle price exceeds original total", () => {
        const items = [makeItem("a", 1, 1), makeItem("b", 1, 1)];
        const result = evaluateBundleDeal(items, config);
        expect(result.promotionId).toBe("bundle-deal-applied");
        expect(result.discountAmount).toBe(0);
      });

      it("returns zero discount when bundle price equals original total", () => {
        const items = [makeItem("a", 10, 1), makeItem("b", 5, 1)];
        const exact = { requiredIds: ["a", "b"], bundleDiscountPrice: 15 };
        expect(evaluateBundleDeal(items, exact).discountAmount).toBe(0);
      });

      it("uses only the first matching item when a productId is repeated", () => {
        const items = [makeItem("a", 10, 1), makeItem("a", 100, 1), makeItem("b", 10, 1)];
        expect(evaluateBundleDeal(items, config).discountAmount).toBe(5);
      });

      it("treats an empty requiredIds list as met with a zero discount", () => {
        const empty = { requiredIds: [], bundleDiscountPrice: 0 };
        const result = evaluateBundleDeal([makeItem("a", 10, 1)], empty);
        expect(result.promotionId).toBe("bundle-deal-applied");
        expect(result.discountAmount).toBe(0);
      });
    });
  });

  describe("validateBundleQuantities", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          validateBundleQuantities(undefined as unknown as CartItem[], { a: 1 })
        ).toThrow("Invalid parameters");
      });

      it("throws when requiredMap is missing", () => {
        expect(() =>
          validateBundleQuantities([makeItem("a", 10, 1)], undefined as unknown as Record<string, number>)
        ).toThrow("Invalid parameters");
      });
    });

    it("returns true when every required product meets its minimum quantity", () => {
      const items = [makeItem("a", 10, 2), makeItem("b", 5, 3)];
      expect(validateBundleQuantities(items, { a: 2, b: 1 })).toBe(true);
    });

    it("returns true for an empty requiredMap", () => {
      expect(validateBundleQuantities([], {})).toBe(true);
    });

    it("returns false when a required product is missing from the cart", () => {
      expect(validateBundleQuantities([makeItem("a", 10, 1)], { a: 1, b: 1 })).toBe(false);
    });

    it("returns false for an empty items array when the map is non-empty", () => {
      expect(validateBundleQuantities([], { a: 1 })).toBe(false);
    });

    it("returns false when quantity is below the minimum", () => {
      expect(validateBundleQuantities([makeItem("a", 10, 1)], { a: 2 })).toBe(false);
    });

    it("accepts a quantity equal to the minimum", () => {
      expect(validateBundleQuantities([makeItem("a", 10, 2)], { a: 2 })).toBe(true);
    });

    it("checks only the first item when a productId is repeated", () => {
      const items = [makeItem("a", 10, 1), makeItem("a", 10, 5)];
      expect(validateBundleQuantities(items, { a: 2 })).toBe(false);
    });
  });

  describe("calculatePartialBundleSavings", () => {
    it("returns savings multiplied by matched count", () => {
      expect(calculatePartialBundleSavings(3, 20, 15)).toBe(15);
    });

    it("returns 0 when matchedCount is zero", () => {
      expect(calculatePartialBundleSavings(0, 20, 15)).toBe(0);
    });

    it("returns 0 when matchedCount is negative", () => {
      expect(calculatePartialBundleSavings(-2, 20, 15)).toBe(0);
    });

    it("returns 0 when bundle price is not below the standard price", () => {
      expect(calculatePartialBundleSavings(2, 10, 15)).toBe(0);
    });

    it("returns 0 when bundle price equals the standard price", () => {
      expect(calculatePartialBundleSavings(4, 10, 10)).toBe(0);
    });
  });
});
