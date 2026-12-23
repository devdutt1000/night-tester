import { describe, it, expect } from "vitest";
import {
  evaluateMaxDiscountCap,
  calculateMaxAllowedDiscount,
  validateTotalDiscountDoesNotExceedCart
} from "../src/promotions-max-discount.js";
import { CartItem, PromotionResult } from "../src/promotions-types.js";

describe("promotions-max-discount", () => {
  const makeItem = (unitPrice: number, quantity: number, productId = "p-1"): CartItem => ({
    productId,
    categoryId: "cat-1",
    quantity,
    unitPrice,
    attributes: {}
  });

  const makeResult = (
    promotionId: string,
    discountAmount: number,
    message = `${promotionId} message`
  ): PromotionResult => ({
    promotionId,
    discountAmount,
    freeShipping: false,
    freeItemIds: [],
    message
  });

  describe("evaluateMaxDiscountCap", () => {
    it("throws when results is null", () => {
      expect(() =>
        evaluateMaxDiscountCap(null as unknown as PromotionResult[], [makeItem(10, 1)], 10)
      ).toThrow("Invalid max discount cap parameters");
    });

    it("throws when results is undefined", () => {
      expect(() =>
        evaluateMaxDiscountCap(undefined as unknown as PromotionResult[], [makeItem(10, 1)], 10)
      ).toThrow("Invalid max discount cap parameters");
    });

    it("throws when items is null", () => {
      expect(() =>
        evaluateMaxDiscountCap([makeResult("a", 5)], null as unknown as CartItem[], 10)
      ).toThrow("Invalid max discount cap parameters");
    });

    it("throws when items is undefined", () => {
      expect(() =>
        evaluateMaxDiscountCap([makeResult("a", 5)], undefined as unknown as CartItem[], 10)
      ).toThrow("Invalid max discount cap parameters");
    });

    it("throws when maxPercentageCap is negative", () => {
      expect(() =>
        evaluateMaxDiscountCap([makeResult("a", 5)], [makeItem(10, 1)], -1)
      ).toThrow("Invalid max discount cap parameters");
    });

    it("returns the same results reference when total discount is under the cap", () => {
      const results = [makeResult("a", 5), makeResult("b", 10)];
      const items = [makeItem(100, 1)];
      const out = evaluateMaxDiscountCap(results, items, 50);
      expect(out).toBe(results);
    });

    it("returns the same results reference when total discount equals the cap", () => {
      const results = [makeResult("a", 10)];
      const items = [makeItem(100, 1)];
      const out = evaluateMaxDiscountCap(results, items, 10);
      expect(out).toBe(results);
    });

    it("returns results unchanged for an empty results array", () => {
      const results: PromotionResult[] = [];
      const out = evaluateMaxDiscountCap(results, [makeItem(10, 1)], 10);
      expect(out).toEqual([]);
    });

    it("returns results unchanged when there are no discounts (zero total)", () => {
      const results = [makeResult("a", 0)];
      const out = evaluateMaxDiscountCap(results, [], 0);
      expect(out).toBe(results);
    });

    it("scales discounts proportionally when total exceeds the cap", () => {
      // subtotal 100, cap 10% => max allowed 10; total discount 50 => scale 0.2
      const results = [makeResult("a", 20), makeResult("b", 30)];
      const items = [makeItem(100, 1)];
      const out = evaluateMaxDiscountCap(results, items, 10);

      expect(out).toHaveLength(2);
      expect(out[0].discountAmount).toBeCloseTo(4);
      expect(out[1].discountAmount).toBeCloseTo(6);
      const total = out.reduce((s, r) => s + r.discountAmount, 0);
      expect(total).toBeCloseTo(10);
    });

    it("appends the cap percentage to each result message", () => {
      const results = [makeResult("a", 20, "Save 20"), makeResult("b", 30, "Save 30")];
      const items = [makeItem(100, 1)];
      const out = evaluateMaxDiscountCap(results, items, 10);

      expect(out[0].message).toBe("Save 20 (Capped at 10%)");
      expect(out[1].message).toBe("Save 30 (Capped at 10%)");
    });

    it("preserves the other fields of each result when capping", () => {
      const result: PromotionResult = {
        promotionId: "promo-x",
        discountAmount: 50,
        freeShipping: true,
        freeItemIds: ["item-1"],
        message: "Free stuff"
      };
      const out = evaluateMaxDiscountCap([result], [makeItem(100, 1)], 10);

      expect(out[0].promotionId).toBe("promo-x");
      expect(out[0].freeShipping).toBe(true);
      expect(out[0].freeItemIds).toEqual(["item-1"]);
      expect(out[0].discountAmount).toBeCloseTo(10);
    });

    it("does not mutate the input results when capping", () => {
      const results = [makeResult("a", 20, "orig"), makeResult("b", 30, "orig")];
      const snapshot = JSON.parse(JSON.stringify(results));
      evaluateMaxDiscountCap(results, [makeItem(100, 1)], 10);

      expect(results).toEqual(snapshot);
    });

    it("returns a new array (not the input) when capping occurs", () => {
      const results = [makeResult("a", 50)];
      const out = evaluateMaxDiscountCap(results, [makeItem(100, 1)], 10);

      expect(out).not.toBe(results);
    });

    it("computes subtotal from unitPrice times quantity across items", () => {
      // subtotal = 10*2 + 5.5*4 + 1*1 = 43; cap 10% => 4.3 allowed
      const items = [makeItem(10, 2), makeItem(5.5, 4), makeItem(1, 1)];
      const results = [makeResult("a", 10)];
      const out = evaluateMaxDiscountCap(results, items, 10);

      expect(out[0].discountAmount).toBeCloseTo(4.3);
    });

    it("caps all discounts to zero when cap is 0%", () => {
      const results = [makeResult("a", 20), makeResult("b", 30)];
      const out = evaluateMaxDiscountCap(results, [makeItem(100, 1)], 0);

      expect(out[0].discountAmount).toBeCloseTo(0);
      expect(out[1].discountAmount).toBeCloseTo(0);
    });

    it("caps to zero when cart is empty and discounts exist", () => {
      const results = [makeResult("a", 15)];
      const out = evaluateMaxDiscountCap(results, [], 25);

      expect(out[0].discountAmount).toBeCloseTo(0);
      expect(out[0].message).toBe("a message (Capped at 25%)");
    });

    it("does not cap when cap is 100% and discount is within subtotal", () => {
      const results = [makeResult("a", 60)];
      const out = evaluateMaxDiscountCap(results, [makeItem(100, 1)], 100);
      expect(out).toBe(results);
    });
  });

  describe("calculateMaxAllowedDiscount", () => {
    it("throws when subtotal is negative", () => {
      expect(() => calculateMaxAllowedDiscount(-1, 10)).toThrow("Invalid subtotal or percentage");
    });

    it("throws when percentage is negative", () => {
      expect(() => calculateMaxAllowedDiscount(100, -5)).toThrow("Invalid subtotal or percentage");
    });

    it("throws when both are negative", () => {
      expect(() => calculateMaxAllowedDiscount(-100, -5)).toThrow("Invalid subtotal or percentage");
    });

    it("returns zero for a zero subtotal", () => {
      expect(calculateMaxAllowedDiscount(0, 20)).toBe(0);
    });

    it("returns zero for a zero percentage", () => {
      expect(calculateMaxAllowedDiscount(200, 0)).toBe(0);
    });

    it("calculates the percentage of the subtotal", () => {
      expect(calculateMaxAllowedDiscount(200, 15)).toBe(30);
    });

    it("returns the full subtotal at 100%", () => {
      expect(calculateMaxAllowedDiscount(87.5, 100)).toBeCloseTo(87.5);
    });

    it("handles fractional results", () => {
      expect(calculateMaxAllowedDiscount(99.99, 10)).toBeCloseTo(9.999);
    });

    it("allows percentages above 100 without throwing", () => {
      expect(calculateMaxAllowedDiscount(100, 150)).toBeCloseTo(150);
    });
  });

  describe("validateTotalDiscountDoesNotExceedCart", () => {
    it("throws when totalDiscount is negative", () => {
      expect(() => validateTotalDiscountDoesNotExceedCart(-1, 100)).toThrow("Invalid amounts");
    });

    it("throws when subtotal is negative", () => {
      expect(() => validateTotalDiscountDoesNotExceedCart(10, -100)).toThrow("Invalid amounts");
    });

    it("throws when both amounts are negative", () => {
      expect(() => validateTotalDiscountDoesNotExceedCart(-10, -100)).toThrow("Invalid amounts");
    });

    it("returns true when discount is below the subtotal", () => {
      expect(validateTotalDiscountDoesNotExceedCart(10, 100)).toBe(true);
    });

    it("returns true when discount equals the subtotal", () => {
      expect(validateTotalDiscountDoesNotExceedCart(100, 100)).toBe(true);
    });

    it("returns false when discount exceeds the subtotal", () => {
      expect(validateTotalDiscountDoesNotExceedCart(100.01, 100)).toBe(false);
    });

    it("returns true when both discount and subtotal are zero", () => {
      expect(validateTotalDiscountDoesNotExceedCart(0, 0)).toBe(true);
    });

    it("returns false when subtotal is zero and discount is positive", () => {
      expect(validateTotalDiscountDoesNotExceedCart(5, 0)).toBe(false);
    });
  });
});
