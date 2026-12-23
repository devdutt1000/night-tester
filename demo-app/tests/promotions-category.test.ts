import { describe, it, expect } from "vitest";
import {
  evaluateCategoryDiscount,
  filterItemsByCategory,
  calculateCategorySubtotal
} from "../src/promotions-category.js";
import { CartItem } from "../src/promotions-types.js";

describe("promotions-category", () => {
  const makeItem = (
    categoryId: string,
    unitPrice: number,
    quantity: number,
    productId = "p-1"
  ): CartItem => ({
    productId,
    categoryId,
    quantity,
    unitPrice,
    attributes: {}
  });

  describe("evaluateCategoryDiscount", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          evaluateCategoryDiscount(undefined as unknown as CartItem[], "shoes", 10)
        ).toThrow("Invalid category discount parameters");
      });

      it("throws when targetCategory is empty", () => {
        expect(() =>
          evaluateCategoryDiscount([makeItem("shoes", 10, 1)], "", 10)
        ).toThrow("Invalid category discount parameters");
      });

      it("throws when discountPercent is negative", () => {
        expect(() =>
          evaluateCategoryDiscount([makeItem("shoes", 10, 1)], "shoes", -1)
        ).toThrow("Invalid category discount parameters");
      });

      it("accepts zero discountPercent without throwing", () => {
        const result = evaluateCategoryDiscount([makeItem("shoes", 10, 2)], "shoes", 0);
        expect(result.promotionId).toBe("category-shoes");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("Category discount of 0% applied to shoes");
      });

      it("does not cap discountPercent above 100", () => {
        const result = evaluateCategoryDiscount([makeItem("shoes", 10, 1)], "shoes", 150);
        expect(result.discountAmount).toBe(15);
      });
    });

    describe("no matching items", () => {
      it("returns category-none for an empty items array", () => {
        expect(evaluateCategoryDiscount([], "shoes", 10)).toEqual({
          promotionId: "category-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "No items match target category"
        });
      });

      it("returns category-none when no item is in the category", () => {
        const result = evaluateCategoryDiscount([makeItem("hats", 10, 1)], "shoes", 10);
        expect(result.promotionId).toBe("category-none");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("No items match target category");
      });

      it("returns category-none when matching items have zero subtotal", () => {
        const result = evaluateCategoryDiscount(
          [makeItem("shoes", 0, 3), makeItem("shoes", 10, 0)],
          "shoes",
          10
        );
        expect(result.promotionId).toBe("category-none");
        expect(result.discountAmount).toBe(0);
      });

      it("returns category-none when matching items have a negative subtotal", () => {
        const result = evaluateCategoryDiscount([makeItem("shoes", -5, 2)], "shoes", 10);
        expect(result.promotionId).toBe("category-none");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("category matching", () => {
      it("matches the category case-sensitively", () => {
        const result = evaluateCategoryDiscount([makeItem("Shoes", 10, 1)], "shoes", 10);
        expect(result.promotionId).toBe("category-none");
        expect(result.discountAmount).toBe(0);
      });

      it("only discounts items in the target category", () => {
        const items = [makeItem("shoes", 10, 2), makeItem("hats", 100, 5)];
        const result = evaluateCategoryDiscount(items, "shoes", 10);
        expect(result.discountAmount).toBe(2);
      });
    });

    describe("discount computation", () => {
      it("sums unitPrice * quantity across matching items", () => {
        const items = [
          makeItem("shoes", 10, 2, "p-1"),
          makeItem("shoes", 5.5, 4, "p-2")
        ];
        const result = evaluateCategoryDiscount(items, "shoes", 50);
        // subtotal = 20 + 22 = 42; 50% = 21
        expect(result.discountAmount).toBe(21);
      });

      it("computes a fractional discount amount", () => {
        const result = evaluateCategoryDiscount([makeItem("shoes", 19.99, 1)], "shoes", 15);
        expect(result.discountAmount).toBeCloseTo(2.9985, 4);
      });

      it("returns the discount with the expected success shape", () => {
        const result = evaluateCategoryDiscount([makeItem("shoes", 100, 1)], "shoes", 20);
        expect(result).toEqual({
          promotionId: "category-shoes",
          discountAmount: 20,
          freeShipping: false,
          freeItemIds: [],
          message: "Category discount of 20% applied to shoes"
        });
      });

      it("keeps the category casing as passed in the promotionId and message", () => {
        const items = [makeItem("ACC", 100, 1)];
        const result = evaluateCategoryDiscount(items, "ACC", 10);
        expect(result.promotionId).toBe("category-ACC");
        expect(result.message).toBe("Category discount of 10% applied to ACC");
      });
    });
  });

  describe("filterItemsByCategory", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          filterItemsByCategory(undefined as unknown as CartItem[], "shoes")
        ).toThrow("Items and categoryId required");
      });

      it("throws when categoryId is empty", () => {
        expect(() => filterItemsByCategory([makeItem("shoes", 10, 1)], "")).toThrow(
          "Items and categoryId required"
        );
      });
    });

    it("returns an empty array when no items match", () => {
      expect(filterItemsByCategory([makeItem("hats", 10, 1)], "shoes")).toEqual([]);
    });

    it("returns an empty array for an empty items list", () => {
      expect(filterItemsByCategory([], "shoes")).toEqual([]);
    });

    it("matches the category case-sensitively", () => {
      const items = [makeItem("Shoes", 10, 1), makeItem("shoes", 5, 1)];
      const result = filterItemsByCategory(items, "shoes");
      expect(result).toHaveLength(1);
      expect(result[0].categoryId).toBe("shoes");
    });

    it("keeps original order and returns the same item references", () => {
      const a = makeItem("shoes", 1, 1, "p-a");
      const b = makeItem("hats", 2, 1, "p-b");
      const c = makeItem("shoes", 3, 1, "p-c");
      const result = filterItemsByCategory([a, b, c], "shoes");
      expect(result.map(i => i.productId)).toEqual(["p-a", "p-c"]);
      expect(result[0]).toBe(a);
      expect(result[1]).toBe(c);
    });

    it("does not mutate the input array", () => {
      const items = [makeItem("shoes", 1, 1), makeItem("hats", 2, 1)];
      const snapshot = [...items];
      filterItemsByCategory(items, "shoes");
      expect(items).toEqual(snapshot);
    });
  });

  describe("calculateCategorySubtotal", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          calculateCategorySubtotal(undefined as unknown as CartItem[], "shoes")
        ).toThrow("Invalid parameters");
      });

      it("throws when categoryId is empty", () => {
        expect(() => calculateCategorySubtotal([makeItem("shoes", 10, 1)], "")).toThrow(
          "Invalid parameters"
        );
      });
    });

    it("returns 0 for an empty items list", () => {
      expect(calculateCategorySubtotal([], "shoes")).toBe(0);
    });

    it("returns 0 when no item matches the category", () => {
      expect(calculateCategorySubtotal([makeItem("hats", 10, 3)], "shoes")).toBe(0);
    });

    it("sums unitPrice * quantity for matching items only", () => {
      const items = [
        makeItem("shoes", 10, 2),
        makeItem("shoes", 2.5, 4),
        makeItem("hats", 1000, 1)
      ];
      expect(calculateCategorySubtotal(items, "shoes")).toBe(30);
    });

    it("matches the category case-sensitively", () => {
      const items = [makeItem("Shoes", 7, 3)];
      expect(calculateCategorySubtotal(items, "shoes")).toBe(0);
    });

    it("counts zero-quantity items as zero", () => {
      expect(calculateCategorySubtotal([makeItem("shoes", 50, 0)], "shoes")).toBe(0);
    });
  });
});
