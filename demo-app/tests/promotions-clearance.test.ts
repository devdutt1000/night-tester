import { describe, it, expect } from "vitest";
import {
  evaluateClearanceDiscount,
  isItemClearance,
  filterClearanceItems
} from "../src/promotions-clearance.js";
import { CartItem } from "../src/promotions-types.js";

describe("promotions-clearance", () => {
  const makeItem = (
    categoryId: string,
    unitPrice: number,
    quantity: number,
    isClearance: string | null = "true",
    productId = "p-1"
  ): CartItem => ({
    productId,
    categoryId,
    quantity,
    unitPrice,
    attributes: isClearance === null ? {} : { isClearance }
  });

  describe("evaluateClearanceDiscount", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          evaluateClearanceDiscount(undefined as unknown as CartItem[], "shoes", 10)
        ).toThrow("Invalid clearance parameters");
      });

      it("throws when clearanceCategory is empty", () => {
        expect(() =>
          evaluateClearanceDiscount([makeItem("shoes", 10, 1)], "", 10)
        ).toThrow("Invalid clearance parameters");
      });

      it("throws when clearanceDiscountPercent is negative", () => {
        expect(() =>
          evaluateClearanceDiscount([makeItem("shoes", 10, 1)], "shoes", -1)
        ).toThrow("Invalid clearance parameters");
      });

      it("accepts zero clearanceDiscountPercent without throwing", () => {
        const result = evaluateClearanceDiscount([makeItem("shoes", 10, 2)], "shoes", 0);
        expect(result.promotionId).toBe("clearance-discount-applied");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("Clearance discount of 0% applied");
      });

      it("does not cap clearanceDiscountPercent above 100", () => {
        const result = evaluateClearanceDiscount([makeItem("shoes", 10, 1)], "shoes", 150);
        expect(result.discountAmount).toBe(15);
      });
    });

    describe("no clearance items", () => {
      it("returns clearance-none for an empty items array", () => {
        expect(evaluateClearanceDiscount([], "shoes", 10)).toEqual({
          promotionId: "clearance-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "No clearance items found"
        });
      });

      it("returns clearance-none when no item is in the clearance category", () => {
        const result = evaluateClearanceDiscount([makeItem("hats", 10, 1)], "shoes", 10);
        expect(result.promotionId).toBe("clearance-none");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("No clearance items found");
      });

      it("returns clearance-none when the category matches but isClearance is missing", () => {
        const result = evaluateClearanceDiscount(
          [makeItem("shoes", 10, 1, null)],
          "shoes",
          10
        );
        expect(result.promotionId).toBe("clearance-none");
        expect(result.discountAmount).toBe(0);
      });

      it("returns clearance-none when isClearance is not exactly 'true'", () => {
        const items = [
          makeItem("shoes", 10, 1, "false"),
          makeItem("shoes", 10, 1, "TRUE"),
          makeItem("shoes", 10, 1, "yes")
        ];
        const result = evaluateClearanceDiscount(items, "shoes", 10);
        expect(result.promotionId).toBe("clearance-none");
        expect(result.discountAmount).toBe(0);
      });

      it("returns clearance-none when matching items have zero subtotal", () => {
        const result = evaluateClearanceDiscount(
          [makeItem("shoes", 0, 3), makeItem("shoes", 10, 0)],
          "shoes",
          10
        );
        expect(result.promotionId).toBe("clearance-none");
        expect(result.discountAmount).toBe(0);
      });

      it("returns clearance-none when matching items have a negative subtotal", () => {
        const result = evaluateClearanceDiscount([makeItem("shoes", -5, 2)], "shoes", 10);
        expect(result.promotionId).toBe("clearance-none");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("clearance matching", () => {
      it("matches the category case-sensitively", () => {
        const result = evaluateClearanceDiscount([makeItem("Shoes", 10, 1)], "shoes", 10);
        expect(result.promotionId).toBe("clearance-none");
        expect(result.discountAmount).toBe(0);
      });

      it("ignores clearance-flagged items outside the target category", () => {
        const items = [makeItem("shoes", 10, 2), makeItem("hats", 100, 5)];
        const result = evaluateClearanceDiscount(items, "shoes", 10);
        expect(result.discountAmount).toBe(2);
      });

      it("ignores non-clearance items in the target category", () => {
        const items = [makeItem("shoes", 10, 2, "false"), makeItem("shoes", 50, 1)];
        const result = evaluateClearanceDiscount(items, "shoes", 10);
        expect(result.discountAmount).toBe(5);
      });
    });

    describe("discount computation", () => {
      it("sums unitPrice * quantity across matching clearance items", () => {
        const items = [
          makeItem("shoes", 10, 2, "true", "p-1"),
          makeItem("shoes", 5.5, 4, "true", "p-2")
        ];
        const result = evaluateClearanceDiscount(items, "shoes", 50);
        // subtotal = 20 + 22 = 42; 50% = 21
        expect(result.discountAmount).toBe(21);
      });

      it("computes a fractional discount amount", () => {
        const result = evaluateClearanceDiscount([makeItem("shoes", 19.99, 1)], "shoes", 15);
        expect(result.discountAmount).toBeCloseTo(2.9985, 4);
      });

      it("returns the success shape with clearance-discount-applied", () => {
        const result = evaluateClearanceDiscount([makeItem("shoes", 100, 1)], "shoes", 20);
        expect(result).toEqual({
          promotionId: "clearance-discount-applied",
          discountAmount: 20,
          freeShipping: false,
          freeItemIds: [],
          message: "Clearance discount of 20% applied"
        });
      });

      it("keeps the category casing as passed in the result", () => {
        const result = evaluateClearanceDiscount([makeItem("ACC", 100, 1)], "ACC", 10);
        expect(result.promotionId).toBe("clearance-discount-applied");
        expect(result.discountAmount).toBe(10);
      });
    });
  });

  describe("isItemClearance", () => {
    it("throws when item is missing", () => {
      expect(() => isItemClearance(undefined as unknown as CartItem)).toThrow("Item required");
    });

    it("returns true when isClearance is 'true'", () => {
      expect(isItemClearance(makeItem("shoes", 10, 1, "true"))).toBe(true);
    });

    it("returns false when isClearance is 'false'", () => {
      expect(isItemClearance(makeItem("shoes", 10, 1, "false"))).toBe(false);
    });

    it("returns false when isClearance is not exactly 'true'", () => {
      expect(isItemClearance(makeItem("shoes", 10, 1, "TRUE"))).toBe(false);
    });

    it("does not depend on the category", () => {
      expect(isItemClearance(makeItem("hats", 10, 1, "true"))).toBe(true);
    });
  });

  describe("filterClearanceItems", () => {
    it("throws when items is missing", () => {
      expect(() => filterClearanceItems(undefined as unknown as CartItem[])).toThrow(
        "Items array required"
      );
    });

    it("returns an empty array for an empty items list", () => {
      expect(filterClearanceItems([])).toEqual([]);
    });

    it("returns an empty array when no item is flagged as clearance", () => {
      expect(filterClearanceItems([makeItem("shoes", 10, 1, "false")])).toEqual([]);
    });

    it("keeps only clearance-flagged items across categories", () => {
      const items = [
        makeItem("shoes", 10, 1, "true", "p-a"),
        makeItem("hats", 20, 1, "false", "p-b"),
        makeItem("hats", 30, 1, "true", "p-c")
      ];
      const result = filterClearanceItems(items);
      expect(result.map(i => i.productId)).toEqual(["p-a", "p-c"]);
    });

    it("keeps original order and returns the same item references", () => {
      const a = makeItem("shoes", 1, 1, "true", "p-a");
      const b = makeItem("hats", 2, 1, "false", "p-b");
      const c = makeItem("hats", 3, 1, "true", "p-c");
      const result = filterClearanceItems([a, b, c]);
      expect(result).toHaveLength(2);
      expect(result[0]).toBe(a);
      expect(result[1]).toBe(c);
    });

    it("does not mutate the input array", () => {
      const items = [makeItem("shoes", 1, 1, "true"), makeItem("hats", 2, 1, "false")];
      const snapshot = [...items];
      filterClearanceItems(items);
      expect(items).toEqual(snapshot);
    });
  });
});
