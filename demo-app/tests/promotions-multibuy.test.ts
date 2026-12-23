import { describe, it, expect } from "vitest";
import {
  evaluateMultiBuyDiscount,
  validateMultiBuyQuantity,
  calculateMultiBuySavings
} from "../src/promotions-multibuy.js";
import { CartItem } from "../src/promotions-types.js";

describe("promotions-multibuy", () => {
  const makeItem = (
    productId: string,
    categoryId: string,
    unitPrice: number,
    quantity: number
  ): CartItem => ({
    productId,
    categoryId,
    quantity,
    unitPrice,
    attributes: {}
  });

  describe("evaluateMultiBuyDiscount", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          evaluateMultiBuyDiscount(undefined as unknown as CartItem[], "cat-1", 2, 10)
        ).toThrow("Invalid multi-buy parameters");
      });

      it("throws when items is null", () => {
        expect(() =>
          evaluateMultiBuyDiscount(null as unknown as CartItem[], "cat-1", 2, 10)
        ).toThrow("Invalid multi-buy parameters");
      });

      it("throws when targetCategoryId is empty", () => {
        expect(() =>
          evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 2)], "", 2, 10)
        ).toThrow("Invalid multi-buy parameters");
      });

      it("throws when requiredQty is zero", () => {
        expect(() =>
          evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 2)], "cat-1", 0, 10)
        ).toThrow("Invalid multi-buy parameters");
      });

      it("throws when requiredQty is negative", () => {
        expect(() =>
          evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 2)], "cat-1", -1, 10)
        ).toThrow("Invalid multi-buy parameters");
      });

      it("throws when discountPercent is negative", () => {
        expect(() =>
          evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 2)], "cat-1", 2, -5)
        ).toThrow("Invalid multi-buy parameters");
      });

      it("accepts a zero discountPercent without throwing", () => {
        const result = evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 2)], "cat-1", 2, 0);
        expect(result.promotionId).toBe("multibuy-applied");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("requirement not met", () => {
      it("returns multibuy-none when matching quantity is below requirement", () => {
        const result = evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 1)], "cat-1", 2, 10);
        expect(result).toEqual({
          promotionId: "multibuy-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Multi-buy quantity requirement not met"
        });
      });

      it("returns multibuy-none when no items match the category", () => {
        const result = evaluateMultiBuyDiscount([makeItem("a", "cat-2", 10, 5)], "cat-1", 2, 10);
        expect(result.promotionId).toBe("multibuy-none");
        expect(result.discountAmount).toBe(0);
      });

      it("returns multibuy-none for an empty items array", () => {
        const result = evaluateMultiBuyDiscount([], "cat-1", 1, 10);
        expect(result.promotionId).toBe("multibuy-none");
        expect(result.discountAmount).toBe(0);
      });

      it("ignores zero-quantity matching items when counting", () => {
        const result = evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 0)], "cat-1", 1, 10);
        expect(result.promotionId).toBe("multibuy-none");
      });
    });

    describe("requirement met", () => {
      it("applies discount when matching quantity equals requirement", () => {
        const result = evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 2)], "cat-1", 2, 10);
        expect(result.promotionId).toBe("multibuy-applied");
        expect(result.discountAmount).toBe(2);
        expect(result.freeShipping).toBe(false);
        expect(result.freeItemIds).toEqual([]);
        expect(result.message).toBe("Multi-buy discount of 10% applied");
      });

      it("applies discount when matching quantity exceeds requirement", () => {
        const result = evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 5)], "cat-1", 2, 20);
        expect(result.promotionId).toBe("multibuy-applied");
        expect(result.discountAmount).toBe(10);
      });

      it("sums quantity and spend across multiple matching items", () => {
        const items = [
          makeItem("a", "cat-1", 10, 1),
          makeItem("b", "cat-1", 5, 2),
          makeItem("c", "cat-2", 100, 10)
        ];
        const result = evaluateMultiBuyDiscount(items, "cat-1", 3, 10);
        // matching qty 3 (meets requirement), spend 10 + 10 = 20, 10% => 2
        expect(result.promotionId).toBe("multibuy-applied");
        expect(result.discountAmount).toBe(2);
      });

      it("excludes non-matching categories from the discount base", () => {
        const items = [
          makeItem("a", "cat-1", 10, 2),
          makeItem("b", "cat-2", 1000, 2)
        ];
        const result = evaluateMultiBuyDiscount(items, "cat-1", 2, 50);
        expect(result.discountAmount).toBe(10);
      });

      it("returns zero discount when discountPercent is zero", () => {
        const result = evaluateMultiBuyDiscount([makeItem("a", "cat-1", 10, 2)], "cat-1", 2, 0);
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("Multi-buy discount of 0% applied");
      });

      it("computes fractional discounts without rounding", () => {
        const result = evaluateMultiBuyDiscount([makeItem("a", "cat-1", 9.99, 3)], "cat-1", 3, 15);
        expect(result.discountAmount).toBeCloseTo((9.99 * 3 * 15) / 100, 10);
      });
    });
  });

  describe("validateMultiBuyQuantity", () => {
    it("throws when currentQty is negative", () => {
      expect(() => validateMultiBuyQuantity(-1, 2)).toThrow("Invalid quantities");
    });

    it("throws when requiredQty is zero", () => {
      expect(() => validateMultiBuyQuantity(2, 0)).toThrow("Invalid quantities");
    });

    it("throws when requiredQty is negative", () => {
      expect(() => validateMultiBuyQuantity(2, -1)).toThrow("Invalid quantities");
    });

    it("returns false when currentQty is zero", () => {
      expect(validateMultiBuyQuantity(0, 1)).toBe(false);
    });

    it("returns false when currentQty is below requiredQty", () => {
      expect(validateMultiBuyQuantity(1, 2)).toBe(false);
    });

    it("returns true when currentQty equals requiredQty", () => {
      expect(validateMultiBuyQuantity(2, 2)).toBe(true);
    });

    it("returns true when currentQty exceeds requiredQty", () => {
      expect(validateMultiBuyQuantity(10, 2)).toBe(true);
    });
  });

  describe("calculateMultiBuySavings", () => {
    it("throws when spend is negative", () => {
      expect(() => calculateMultiBuySavings(-1, 10)).toThrow("Invalid spend or percent");
    });

    it("throws when discountPercent is negative", () => {
      expect(() => calculateMultiBuySavings(100, -1)).toThrow("Invalid spend or percent");
    });

    it("returns zero when spend is zero", () => {
      expect(calculateMultiBuySavings(0, 25)).toBe(0);
    });

    it("returns zero when discountPercent is zero", () => {
      expect(calculateMultiBuySavings(200, 0)).toBe(0);
    });

    it("computes percentage of spend", () => {
      expect(calculateMultiBuySavings(200, 15)).toBe(30);
    });

    it("handles 100 percent discount", () => {
      expect(calculateMultiBuySavings(80, 100)).toBe(80);
    });

    it("computes fractional savings", () => {
      expect(calculateMultiBuySavings(10, 33)).toBeCloseTo(3.3, 10);
    });
  });
});
