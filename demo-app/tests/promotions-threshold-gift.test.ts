import { describe, it, expect } from "vitest";
import {
  evaluateThresholdFreeGift,
  validateThresholdRequirement,
  calculateThresholdDifference,
} from "../src/promotions-threshold-gift.js";
import type { CartItem } from "../src/promotions-types.js";

function item(unitPrice: number, quantity: number): CartItem {
  return {
    productId: `p-${unitPrice}-${quantity}`,
    categoryId: "cat-1",
    quantity,
    unitPrice,
    attributes: {},
  };
}

describe("evaluateThresholdFreeGift", () => {
  it("throws when items is undefined", () => {
    expect(() =>
      evaluateThresholdFreeGift(undefined as unknown as CartItem[], 100, "gift-1")
    ).toThrow("Invalid threshold free gift parameters");
  });

  it("throws when items is null", () => {
    expect(() =>
      evaluateThresholdFreeGift(null as unknown as CartItem[], 100, "gift-1")
    ).toThrow("Invalid threshold free gift parameters");
  });

  it("throws when threshold is negative", () => {
    expect(() =>
      evaluateThresholdFreeGift([item(10, 1)], -1, "gift-1")
    ).toThrow("Invalid threshold free gift parameters");
  });

  it("throws when giftId is empty", () => {
    expect(() => evaluateThresholdFreeGift([item(10, 1)], 0, "")).toThrow(
      "Invalid threshold free gift parameters"
    );
  });

  it("accepts a zero threshold with an empty cart", () => {
    const result = evaluateThresholdFreeGift([], 0, "gift-1");
    expect(result.promotionId).toBe("threshold-gift-applied");
    expect(result.freeItemIds).toEqual(["gift-1"]);
  });

  it("returns threshold-gift-none when the subtotal is below the threshold", () => {
    const result = evaluateThresholdFreeGift([item(10, 2)], 25, "gift-1");
    expect(result).toEqual({
      promotionId: "threshold-gift-none",
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: "Subtotal does not meet threshold for free gift",
    });
  });

  it("returns threshold-gift-applied when the subtotal exactly equals the threshold", () => {
    const result = evaluateThresholdFreeGift([item(10, 2)], 20, "gift-1");
    expect(result).toEqual({
      promotionId: "threshold-gift-applied",
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: ["gift-1"],
      message: "Free gift earned via spend threshold",
    });
  });

  it("returns threshold-gift-applied when the subtotal exceeds the threshold", () => {
    const result = evaluateThresholdFreeGift([item(50, 1)], 20, "gift-9");
    expect(result.promotionId).toBe("threshold-gift-applied");
    expect(result.freeItemIds).toEqual(["gift-9"]);
  });

  it("sums unitPrice * quantity across multiple items", () => {
    // 10*3 + 5*4 = 50
    const items = [item(10, 3), item(5, 4)];
    expect(evaluateThresholdFreeGift(items, 50, "gift-1").promotionId).toBe(
      "threshold-gift-applied"
    );
    expect(evaluateThresholdFreeGift(items, 51, "gift-1").promotionId).toBe(
      "threshold-gift-none"
    );
  });

  it("treats an item with zero quantity as contributing nothing", () => {
    const items = [item(100, 0), item(5, 1)];
    expect(evaluateThresholdFreeGift(items, 6, "gift-1").promotionId).toBe(
      "threshold-gift-none"
    );
  });

  it("returns threshold-gift-none for an empty cart with a positive threshold", () => {
    const result = evaluateThresholdFreeGift([], 1, "gift-1");
    expect(result.promotionId).toBe("threshold-gift-none");
    expect(result.freeItemIds).toEqual([]);
  });

  it("always reports no discount and no free shipping", () => {
    const applied = evaluateThresholdFreeGift([item(100, 1)], 1, "gift-1");
    const none = evaluateThresholdFreeGift([item(1, 1)], 100, "gift-1");
    for (const result of [applied, none]) {
      expect(result.discountAmount).toBe(0);
      expect(result.freeShipping).toBe(false);
    }
  });
});

describe("validateThresholdRequirement", () => {
  it("throws when subtotal is negative", () => {
    expect(() => validateThresholdRequirement(-1, 10)).toThrow("Invalid amounts");
  });

  it("throws when threshold is negative", () => {
    expect(() => validateThresholdRequirement(10, -1)).toThrow("Invalid amounts");
  });

  it("returns true when subtotal exactly equals threshold", () => {
    expect(validateThresholdRequirement(100, 100)).toBe(true);
  });

  it("returns true when subtotal exceeds threshold", () => {
    expect(validateThresholdRequirement(150, 100)).toBe(true);
  });

  it("returns false when subtotal is below threshold", () => {
    expect(validateThresholdRequirement(99, 100)).toBe(false);
  });

  it("returns true when both values are zero", () => {
    expect(validateThresholdRequirement(0, 0)).toBe(true);
  });
});

describe("calculateThresholdDifference", () => {
  it("throws when subtotal is negative", () => {
    expect(() => calculateThresholdDifference(-1, 10)).toThrow("Invalid amounts");
  });

  it("throws when threshold is negative", () => {
    expect(() => calculateThresholdDifference(10, -1)).toThrow("Invalid amounts");
  });

  it("returns the remaining amount when subtotal is below threshold", () => {
    expect(calculateThresholdDifference(30, 100)).toBe(70);
  });

  it("returns zero when subtotal exactly equals threshold", () => {
    expect(calculateThresholdDifference(100, 100)).toBe(0);
  });

  it("returns zero when subtotal exceeds threshold", () => {
    expect(calculateThresholdDifference(150, 100)).toBe(0);
  });

  it("returns zero when both values are zero", () => {
    expect(calculateThresholdDifference(0, 0)).toBe(0);
  });

  it("returns the full threshold when subtotal is zero", () => {
    expect(calculateThresholdDifference(0, 40)).toBe(40);
  });
});
