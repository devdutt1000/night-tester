import { describe, it, expect } from "vitest";
import {
  evaluateBrandDiscount,
  filterItemsByBrand,
  calculateBrandSubtotal
} from "../src/promotions-brand.js";
import { CartItem } from "../src/promotions-types.js";

describe("promotions-brand", () => {
  const makeItem = (
    brand: string | undefined,
    unitPrice: number,
    quantity: number,
    productId = "p-1"
  ): CartItem => ({
    productId,
    categoryId: "cat-1",
    quantity,
    unitPrice,
    attributes: brand === undefined ? {} : { brand }
  });

  describe("evaluateBrandDiscount", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          evaluateBrandDiscount(undefined as unknown as CartItem[], "acme", 10)
        ).toThrow("Invalid brand discount parameters");
      });

      it("throws when targetBrand is empty", () => {
        expect(() =>
          evaluateBrandDiscount([makeItem("acme", 10, 1)], "", 10)
        ).toThrow("Invalid brand discount parameters");
      });

      it("throws when discountPercent is negative", () => {
        expect(() =>
          evaluateBrandDiscount([makeItem("acme", 10, 1)], "acme", -1)
        ).toThrow("Invalid brand discount parameters");
      });

      it("accepts zero discountPercent without throwing", () => {
        const result = evaluateBrandDiscount([makeItem("acme", 10, 2)], "acme", 0);
        expect(result.promotionId).toBe("brand-acme");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("Brand discount of 0% applied for acme");
      });

      it("does not cap discountPercent above 100", () => {
        const result = evaluateBrandDiscount([makeItem("acme", 10, 1)], "acme", 150);
        expect(result.discountAmount).toBe(15);
      });
    });

    describe("no matching items", () => {
      it("returns brand-none for an empty items array", () => {
        expect(evaluateBrandDiscount([], "acme", 10)).toEqual({
          promotionId: "brand-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "No items match target brand"
        });
      });

      it("returns brand-none when no item carries the brand", () => {
        const result = evaluateBrandDiscount([makeItem("other", 10, 1)], "acme", 10);
        expect(result.promotionId).toBe("brand-none");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("No items match target brand");
      });

      it("ignores items with no brand attribute", () => {
        const result = evaluateBrandDiscount([makeItem(undefined, 10, 1)], "acme", 10);
        expect(result.promotionId).toBe("brand-none");
      });

      it("returns brand-none when matching items have zero subtotal", () => {
        const result = evaluateBrandDiscount(
          [makeItem("acme", 0, 3), makeItem("acme", 10, 0)],
          "acme",
          10
        );
        expect(result.promotionId).toBe("brand-none");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("brand matching", () => {
      it("matches the brand case-insensitively on both sides", () => {
        const result = evaluateBrandDiscount([makeItem("ACME", 10, 1)], "AcMe", 10);
        expect(result.promotionId).toBe("brand-acme");
        expect(result.discountAmount).toBe(1);
      });

      it("only discounts items of the target brand", () => {
        const items = [makeItem("acme", 10, 2), makeItem("other", 100, 5)];
        const result = evaluateBrandDiscount(items, "acme", 10);
        expect(result.discountAmount).toBe(2);
      });
    });

    describe("discount computation", () => {
      it("sums unitPrice * quantity across matching items", () => {
        const items = [
          makeItem("acme", 10, 2, "p-1"),
          makeItem("acme", 5.5, 4, "p-2")
        ];
        const result = evaluateBrandDiscount(items, "acme", 50);
        // subtotal = 20 + 22 = 42; 50% = 21
        expect(result.discountAmount).toBe(21);
      });

      it("computes a fractional discount amount", () => {
        const result = evaluateBrandDiscount([makeItem("acme", 19.99, 1)], "acme", 15);
        expect(result.discountAmount).toBeCloseTo(2.9985, 4);
      });

      it("returns the discount with the expected success shape", () => {
        const result = evaluateBrandDiscount([makeItem("acme", 100, 1)], "acme", 20);
        expect(result).toEqual({
          promotionId: "brand-acme",
          discountAmount: 20,
          freeShipping: false,
          freeItemIds: [],
          message: "Brand discount of 20% applied for acme"
        });
      });

      it("lowercases the promotionId but keeps the brand as passed in the message", () => {
        const result = evaluateBrandDiscount([makeItem("acme", 100, 1)], "ACME", 10);
        expect(result.promotionId).toBe("brand-acme");
        expect(result.message).toBe("Brand discount of 10% applied for ACME");
      });
    });
  });

  describe("filterItemsByBrand", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          filterItemsByBrand(undefined as unknown as CartItem[], "acme")
        ).toThrow("Items and brand required");
      });

      it("throws when brand is empty", () => {
        expect(() => filterItemsByBrand([makeItem("acme", 10, 1)], "")).toThrow(
          "Items and brand required"
        );
      });
    });

    it("returns an empty array when no items match", () => {
      expect(filterItemsByBrand([makeItem("other", 10, 1)], "acme")).toEqual([]);
    });

    it("returns an empty array for an empty items list", () => {
      expect(filterItemsByBrand([], "acme")).toEqual([]);
    });

    it("excludes items without a brand attribute", () => {
      const items = [makeItem(undefined, 10, 1), makeItem("acme", 5, 1)];
      const result = filterItemsByBrand(items, "acme");
      expect(result).toHaveLength(1);
      expect(result[0].attributes["brand"]).toBe("acme");
    });

    it("matches brand case-insensitively and keeps original order", () => {
      const a = makeItem("Acme", 1, 1, "p-a");
      const b = makeItem("other", 2, 1, "p-b");
      const c = makeItem("ACME", 3, 1, "p-c");
      const result = filterItemsByBrand([a, b, c], "acme");
      expect(result.map(i => i.productId)).toEqual(["p-a", "p-c"]);
    });

    it("does not mutate the input array", () => {
      const items = [makeItem("acme", 1, 1), makeItem("other", 2, 1)];
      const snapshot = [...items];
      filterItemsByBrand(items, "acme");
      expect(items).toEqual(snapshot);
    });
  });

  describe("calculateBrandSubtotal", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          calculateBrandSubtotal(undefined as unknown as CartItem[], "acme")
        ).toThrow("Invalid parameters");
      });

      it("throws when brand is empty", () => {
        expect(() => calculateBrandSubtotal([makeItem("acme", 10, 1)], "")).toThrow(
          "Invalid parameters"
        );
      });
    });

    it("returns 0 for an empty items list", () => {
      expect(calculateBrandSubtotal([], "acme")).toBe(0);
    });

    it("returns 0 when no item matches the brand", () => {
      expect(calculateBrandSubtotal([makeItem("other", 10, 3)], "acme")).toBe(0);
    });

    it("sums unitPrice * quantity for matching items only", () => {
      const items = [
        makeItem("acme", 10, 2),
        makeItem("acme", 2.5, 4),
        makeItem("other", 1000, 1),
        makeItem(undefined, 1000, 1)
      ];
      expect(calculateBrandSubtotal(items, "acme")).toBe(30);
    });

    it("matches brand case-insensitively", () => {
      const items = [makeItem("ACME", 7, 3)];
      expect(calculateBrandSubtotal(items, "acme")).toBe(21);
    });

    it("counts zero-quantity items as zero", () => {
      expect(calculateBrandSubtotal([makeItem("acme", 50, 0)], "acme")).toBe(0);
    });
  });
});
