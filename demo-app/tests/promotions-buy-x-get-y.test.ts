import { describe, it, expect } from "vitest";
import {
  evaluateBuyXGetY,
  calculateFreeItemLimit,
  checkBuyXEligibility
} from "../src/promotions-buy-x-get-y.js";
import { CartItem } from "../src/promotions-types.js";

describe("promotions-buy-x-get-y", () => {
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

  describe("evaluateBuyXGetY", () => {
    describe("parameter validation", () => {
      it("throws when items is missing", () => {
        expect(() =>
          evaluateBuyXGetY(undefined as unknown as CartItem[], "a", 1, "b", 1)
        ).toThrow("Invalid Buy-X-Get-Y parameters");
      });

      it("throws when buyQty is zero", () => {
        expect(() => evaluateBuyXGetY([makeItem("a", 10, 2)], "a", 0, "b", 1)).toThrow(
          "Invalid Buy-X-Get-Y parameters"
        );
      });

      it("throws when buyQty is negative", () => {
        expect(() => evaluateBuyXGetY([makeItem("a", 10, 2)], "a", -1, "b", 1)).toThrow(
          "Invalid Buy-X-Get-Y parameters"
        );
      });

      it("throws when getQty is zero", () => {
        expect(() => evaluateBuyXGetY([makeItem("a", 10, 2)], "a", 1, "b", 0)).toThrow(
          "Invalid Buy-X-Get-Y parameters"
        );
      });

      it("throws when getQty is negative", () => {
        expect(() => evaluateBuyXGetY([makeItem("a", 10, 2)], "a", 1, "b", -3)).toThrow(
          "Invalid Buy-X-Get-Y parameters"
        );
      });

      it("does not throw for an empty items array", () => {
        expect(() => evaluateBuyXGetY([], "a", 1, "b", 1)).not.toThrow();
      });
    });

    describe("criteria not met", () => {
      it("returns bxgyl-none when the buy product is absent", () => {
        const items = [makeItem("b", 5, 2)];
        expect(evaluateBuyXGetY(items, "a", 1, "b", 1)).toEqual({
          promotionId: "bxgyl-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Buy-X-Get-Y criteria not met"
        });
      });

      it("returns bxgyl-none when the get product is absent", () => {
        const items = [makeItem("a", 10, 4)];
        const result = evaluateBuyXGetY(items, "a", 2, "b", 1);
        expect(result.promotionId).toBe("bxgyl-none");
        expect(result.discountAmount).toBe(0);
        expect(result.freeItemIds).toEqual([]);
      });

      it("returns bxgyl-none when buy quantity is below buyQty", () => {
        const items = [makeItem("a", 10, 1), makeItem("b", 5, 2)];
        expect(evaluateBuyXGetY(items, "a", 2, "b", 1).promotionId).toBe("bxgyl-none");
      });

      it("returns bxgyl-none for an empty items array", () => {
        const result = evaluateBuyXGetY([], "a", 1, "b", 1);
        expect(result.promotionId).toBe("bxgyl-none");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("criteria met", () => {
      it("applies one free unit per set bought", () => {
        // buy 2 of a -> 1 set; get 1 of b free
        const items = [makeItem("a", 10, 2), makeItem("b", 5, 3)];
        expect(evaluateBuyXGetY(items, "a", 2, "b", 1)).toEqual({
          promotionId: "bxgy-applied",
          discountAmount: 5,
          freeShipping: false,
          freeItemIds: ["b"],
          message: "Buy 2 get 1 free applied successfully"
        });
      });

      it("floors partial sets", () => {
        // buy 3 of a with 7 units -> 2 sets; get 1 free each -> 2 free
        const items = [makeItem("a", 10, 7), makeItem("b", 5, 10)];
        const result = evaluateBuyXGetY(items, "a", 3, "b", 1);
        expect(result.freeItemIds).toEqual(["b", "b"]);
        expect(result.discountAmount).toBe(10);
      });

      it("multiplies sets by getQty", () => {
        // buy 2 of a with 4 units -> 2 sets; get 3 each -> 6 free, cart has 10
        const items = [makeItem("a", 10, 4), makeItem("b", 2, 10)];
        const result = evaluateBuyXGetY(items, "a", 2, "b", 3);
        expect(result.freeItemIds).toHaveLength(6);
        expect(result.discountAmount).toBe(12);
        expect(result.message).toBe("Buy 2 get 3 free applied successfully");
      });

      it("caps free units at the get-item quantity in the cart", () => {
        // 2 sets would give 2 free, but only 1 of b is in the cart
        const items = [makeItem("a", 10, 4), makeItem("b", 5, 1)];
        const result = evaluateBuyXGetY(items, "a", 2, "b", 1);
        expect(result.freeItemIds).toEqual(["b"]);
        expect(result.discountAmount).toBe(5);
      });

      it("applies zero free units when the get item quantity is zero", () => {
        const items = [makeItem("a", 10, 2), makeItem("b", 5, 0)];
        const result = evaluateBuyXGetY(items, "a", 2, "b", 1);
        expect(result.promotionId).toBe("bxgy-applied");
        expect(result.freeItemIds).toEqual([]);
        expect(result.discountAmount).toBe(0);
      });

      it("uses the first matching item when a productId is repeated", () => {
        const items = [
          makeItem("a", 10, 2),
          makeItem("a", 10, 50),
          makeItem("b", 5, 3)
        ];
        // first a has quantity 2 -> 1 set -> 1 free b
        expect(evaluateBuyXGetY(items, "a", 2, "b", 1).freeItemIds).toEqual(["b"]);
      });

      it("ignores unrelated cart items", () => {
        const items = [makeItem("a", 10, 2), makeItem("b", 5, 1), makeItem("z", 999, 50)];
        expect(evaluateBuyXGetY(items, "a", 2, "b", 1).discountAmount).toBe(5);
      });

      it("supports the buy and get product being the same", () => {
        // 4 of a, buy 2 get 1 of a -> 2 sets -> 2 free, cart has 4
        const items = [makeItem("a", 10, 4)];
        const result = evaluateBuyXGetY(items, "a", 2, "a", 1);
        expect(result.promotionId).toBe("bxgy-applied");
        expect(result.freeItemIds).toEqual(["a", "a"]);
        expect(result.discountAmount).toBe(20);
      });

      it("applies the discount at the get item's unit price", () => {
        const items = [makeItem("a", 1, 2), makeItem("b", 7.5, 2)];
        expect(evaluateBuyXGetY(items, "a", 2, "b", 2).discountAmount).toBe(15);
      });
    });
  });

  describe("calculateFreeItemLimit", () => {
    it("throws when availableQty is negative", () => {
      expect(() => calculateFreeItemLimit(-1, 5)).toThrow("Quantities cannot be negative");
    });

    it("throws when maxAllowed is negative", () => {
      expect(() => calculateFreeItemLimit(5, -1)).toThrow("Quantities cannot be negative");
    });

    it("returns availableQty when it is below maxAllowed", () => {
      expect(calculateFreeItemLimit(2, 5)).toBe(2);
    });

    it("returns maxAllowed when it is below availableQty", () => {
      expect(calculateFreeItemLimit(9, 3)).toBe(3);
    });

    it("returns the shared value when both are equal", () => {
      expect(calculateFreeItemLimit(4, 4)).toBe(4);
    });

    it("returns 0 when either limit is zero", () => {
      expect(calculateFreeItemLimit(0, 5)).toBe(0);
      expect(calculateFreeItemLimit(5, 0)).toBe(0);
    });
  });

  describe("checkBuyXEligibility", () => {
    it("throws when threshold is zero", () => {
      expect(() => checkBuyXEligibility(5, 0)).toThrow("Threshold must be greater than zero");
    });

    it("throws when threshold is negative", () => {
      expect(() => checkBuyXEligibility(5, -2)).toThrow("Threshold must be greater than zero");
    });

    it("returns true when itemCount exceeds the threshold", () => {
      expect(checkBuyXEligibility(5, 3)).toBe(true);
    });

    it("returns true when itemCount equals the threshold", () => {
      expect(checkBuyXEligibility(3, 3)).toBe(true);
    });

    it("returns false when itemCount is below the threshold", () => {
      expect(checkBuyXEligibility(2, 3)).toBe(false);
    });

    it("returns false for a zero itemCount with a positive threshold", () => {
      expect(checkBuyXEligibility(0, 1)).toBe(false);
    });
  });
});
