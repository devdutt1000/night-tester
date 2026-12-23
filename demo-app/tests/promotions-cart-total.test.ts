import { describe, it, expect } from "vitest";
import {
  evaluateCartTotalRules,
  calculateCartSubtotal,
  validateCartItemCount
} from "../src/promotions-cart-total.js";
import { CartItem } from "../src/promotions-types.js";

describe("promotions-cart-total", () => {
  const makeItem = (unitPrice: number, quantity: number, productId = "p-1"): CartItem => ({
    productId,
    categoryId: "cat-1",
    quantity,
    unitPrice,
    attributes: {}
  });

  describe("calculateCartSubtotal", () => {
    it("throws when items is undefined", () => {
      expect(() => calculateCartSubtotal(undefined as unknown as CartItem[])).toThrow(
        "Items array required"
      );
    });

    it("throws when items is null", () => {
      expect(() => calculateCartSubtotal(null as unknown as CartItem[])).toThrow(
        "Items array required"
      );
    });

    it("returns zero for an empty cart", () => {
      expect(calculateCartSubtotal([])).toBe(0);
    });

    it("multiplies unit price by quantity for a single item", () => {
      expect(calculateCartSubtotal([makeItem(10, 3)])).toBe(30);
    });

    it("sums line totals across multiple items", () => {
      const items = [makeItem(10, 2), makeItem(5.5, 4), makeItem(1, 1)];
      expect(calculateCartSubtotal(items)).toBe(43);
    });

    it("returns zero when an item has zero quantity", () => {
      expect(calculateCartSubtotal([makeItem(99, 0)])).toBe(0);
    });

    it("returns zero when an item has a zero unit price", () => {
      expect(calculateCartSubtotal([makeItem(0, 5)])).toBe(0);
    });
  });

  describe("validateCartItemCount", () => {
    it("throws when items is undefined", () => {
      expect(() =>
        validateCartItemCount(undefined as unknown as CartItem[], 5)
      ).toThrow("Invalid parameters");
    });

    it("throws when maxItems is zero", () => {
      expect(() => validateCartItemCount([makeItem(1, 1)], 0)).toThrow("Invalid parameters");
    });

    it("throws when maxItems is negative", () => {
      expect(() => validateCartItemCount([makeItem(1, 1)], -1)).toThrow("Invalid parameters");
    });

    it("returns true for an empty cart", () => {
      expect(validateCartItemCount([], 1)).toBe(true);
    });

    it("returns true when total quantity is below the limit", () => {
      expect(validateCartItemCount([makeItem(1, 2), makeItem(1, 3)], 10)).toBe(true);
    });

    it("returns true when total quantity equals the limit", () => {
      expect(validateCartItemCount([makeItem(1, 2), makeItem(1, 3)], 5)).toBe(true);
    });

    it("returns false when total quantity exceeds the limit", () => {
      expect(validateCartItemCount([makeItem(1, 2), makeItem(1, 4)], 5)).toBe(false);
    });

    it("counts quantity only, ignoring unit price", () => {
      expect(validateCartItemCount([makeItem(1000, 2)], 2)).toBe(true);
    });
  });

  describe("evaluateCartTotalRules", () => {
    describe("parameter validation", () => {
      it("throws when items is undefined", () => {
        expect(() =>
          evaluateCartTotalRules(undefined as unknown as CartItem[], 50, 5)
        ).toThrow("Invalid cart total parameters");
      });

      it("throws when threshold is negative", () => {
        expect(() => evaluateCartTotalRules([makeItem(10, 1)], -0.01, 5)).toThrow(
          "Invalid cart total parameters"
        );
      });

      it("throws when fixedDiscount is negative", () => {
        expect(() => evaluateCartTotalRules([makeItem(10, 1)], 0, -1)).toThrow(
          "Invalid cart total parameters"
        );
      });

      it("accepts a zero threshold and zero discount without throwing", () => {
        const result = evaluateCartTotalRules([makeItem(10, 1)], 0, 0);
        expect(result.promotionId).toBe("cart-total-applied");
        expect(result.discountAmount).toBe(0);
      });

      it("accepts an empty cart when threshold is zero", () => {
        const result = evaluateCartTotalRules([], 0, 5);
        expect(result.promotionId).toBe("cart-total-applied");
      });
    });

    describe("threshold evaluation", () => {
      it("returns cart-total-none when subtotal is below threshold", () => {
        const result = evaluateCartTotalRules([makeItem(10, 2)], 25, 5);
        expect(result).toEqual({
          promotionId: "cart-total-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Cart total below threshold"
        });
      });

      it("returns cart-total-none for an empty cart with a positive threshold", () => {
        const result = evaluateCartTotalRules([], 1, 5);
        expect(result.promotionId).toBe("cart-total-none");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("Cart total below threshold");
      });

      it("applies the discount when subtotal equals the threshold", () => {
        const result = evaluateCartTotalRules([makeItem(10, 5)], 50, 5);
        expect(result.promotionId).toBe("cart-total-applied");
        expect(result.discountAmount).toBe(5);
      });

      it("applies the discount when subtotal exceeds the threshold", () => {
        const result = evaluateCartTotalRules([makeItem(10, 6)], 50, 5);
        expect(result.promotionId).toBe("cart-total-applied");
      });

      it("sums across items when comparing to the threshold", () => {
        const items = [makeItem(10, 2), makeItem(15, 2)];
        const result = evaluateCartTotalRules(items, 50, 7);
        expect(result.promotionId).toBe("cart-total-applied");
        expect(result.discountAmount).toBe(7);
      });
    });

    describe("applied result shape", () => {
      it("returns the full applied result with the fixed discount", () => {
        const result = evaluateCartTotalRules([makeItem(100, 1)], 50, 12.5);
        expect(result).toEqual({
          promotionId: "cart-total-applied",
          discountAmount: 12.5,
          freeShipping: false,
          freeItemIds: [],
          message: "Cart total discount of 12.5 applied"
        });
      });

      it("never grants free shipping or free items", () => {
        const result = evaluateCartTotalRules([makeItem(100, 1)], 0, 10);
        expect(result.freeShipping).toBe(false);
        expect(result.freeItemIds).toEqual([]);
      });
    });
  });
});
