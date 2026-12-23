import { describe, it, expect } from "vitest";
import {
  evaluateGiftWithPurchase,
  validateGiftAvailability,
  calculateGwpEligibilityGap,
} from "../src/promotions-gwp.js";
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

describe("evaluateGiftWithPurchase", () => {
  it("throws when items is missing", () => {
    expect(() =>
      evaluateGiftWithPurchase(undefined as unknown as CartItem[], 100, "gift-1")
    ).toThrow("Invalid GWP parameters");
  });

  it("throws when items is null", () => {
    expect(() =>
      evaluateGiftWithPurchase(null as unknown as CartItem[], 100, "gift-1")
    ).toThrow("Invalid GWP parameters");
  });

  it("throws when spendThreshold is negative", () => {
    expect(() => evaluateGiftWithPurchase([item(10, 1)], -1, "gift-1")).toThrow(
      "Invalid GWP parameters"
    );
  });

  it("throws when giftProductId is empty", () => {
    expect(() => evaluateGiftWithPurchase([item(10, 1)], 0, "")).toThrow(
      "Invalid GWP parameters"
    );
  });

  it("accepts a zero threshold", () => {
    const result = evaluateGiftWithPurchase([], 0, "gift-1");
    expect(result.promotionId).toBe("gwp-applied");
  });

  it("returns gwp-none when the subtotal is below the threshold", () => {
    const result = evaluateGiftWithPurchase([item(10, 2)], 25, "gift-1");
    expect(result).toEqual({
      promotionId: "gwp-none",
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: "Subtotal does not meet GWP threshold",
    });
  });

  it("returns gwp-applied when the subtotal exactly equals the threshold", () => {
    const result = evaluateGiftWithPurchase([item(10, 2)], 20, "gift-1");
    expect(result).toEqual({
      promotionId: "gwp-applied",
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: ["gift-1"],
      message: "Gift with purchase added",
    });
  });

  it("returns gwp-applied when the subtotal exceeds the threshold", () => {
    const result = evaluateGiftWithPurchase([item(50, 1)], 20, "gift-9");
    expect(result.promotionId).toBe("gwp-applied");
    expect(result.freeItemIds).toEqual(["gift-9"]);
  });

  it("sums unitPrice * quantity across multiple items", () => {
    // 10*3 + 5*4 = 50
    const items = [item(10, 3), item(5, 4)];
    expect(evaluateGiftWithPurchase(items, 50, "gift-1").promotionId).toBe(
      "gwp-applied"
    );
    expect(evaluateGiftWithPurchase(items, 51, "gift-1").promotionId).toBe(
      "gwp-none"
    );
  });

  it("treats an item with zero quantity as contributing nothing", () => {
    const items = [item(100, 0), item(5, 1)];
    expect(evaluateGiftWithPurchase(items, 6, "gift-1").promotionId).toBe(
      "gwp-none"
    );
  });

  it("returns gwp-none for an empty cart with a positive threshold", () => {
    const result = evaluateGiftWithPurchase([], 1, "gift-1");
    expect(result.promotionId).toBe("gwp-none");
    expect(result.freeItemIds).toEqual([]);
  });

  it("always reports no discount and no free shipping", () => {
    const applied = evaluateGiftWithPurchase([item(100, 1)], 1, "gift-1");
    const none = evaluateGiftWithPurchase([item(1, 1)], 100, "gift-1");
    for (const result of [applied, none]) {
      expect(result.discountAmount).toBe(0);
      expect(result.freeShipping).toBe(false);
    }
  });
});

describe("validateGiftAvailability", () => {
  it("throws when giftProductId is empty", () => {
    expect(() => validateGiftAvailability("", 5)).toThrow(
      "Invalid gift parameters"
    );
  });

  it("throws when stockCount is negative", () => {
    expect(() => validateGiftAvailability("gift-1", -1)).toThrow(
      "Invalid gift parameters"
    );
  });

  it("returns false when stock is zero", () => {
    expect(validateGiftAvailability("gift-1", 0)).toBe(false);
  });

  it("returns true when stock is positive", () => {
    expect(validateGiftAvailability("gift-1", 1)).toBe(true);
    expect(validateGiftAvailability("gift-1", 250)).toBe(true);
  });
});

describe("calculateGwpEligibilityGap", () => {
  it("throws when subtotal is negative", () => {
    expect(() => calculateGwpEligibilityGap(-1, 10)).toThrow("Invalid values");
  });

  it("throws when threshold is negative", () => {
    expect(() => calculateGwpEligibilityGap(10, -1)).toThrow("Invalid values");
  });

  it("returns the remaining amount when subtotal is below threshold", () => {
    expect(calculateGwpEligibilityGap(30, 100)).toBe(70);
  });

  it("returns zero when subtotal exactly equals threshold", () => {
    expect(calculateGwpEligibilityGap(100, 100)).toBe(0);
  });

  it("returns zero when subtotal exceeds threshold", () => {
    expect(calculateGwpEligibilityGap(150, 100)).toBe(0);
  });

  it("returns zero when both values are zero", () => {
    expect(calculateGwpEligibilityGap(0, 0)).toBe(0);
  });

  it("returns the full threshold when subtotal is zero", () => {
    expect(calculateGwpEligibilityGap(0, 40)).toBe(40);
  });
});
