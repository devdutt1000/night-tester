import { describe, it, expect } from "vitest";
import {
  evaluateVolumeDiscount,
  checkVolumeThreshold,
  calculateVolumeSavings
} from "../src/promotions-volume.js";
import { CartItem, PromotionResult } from "../src/promotions-types.js";

function makeItem(quantity: number, unitPrice: number, productId = "p"): CartItem {
  return {
    productId,
    categoryId: "cat",
    quantity,
    unitPrice,
    attributes: {}
  };
}

describe("promotions-volume", () => {
  describe("evaluateVolumeDiscount", () => {
    describe("parameter validation", () => {
      it("throws when items is null", () => {
        expect(() =>
          evaluateVolumeDiscount(null as unknown as CartItem[], 5, 10)
        ).toThrow("Invalid volume discount parameters");
      });

      it("throws when items is undefined", () => {
        expect(() =>
          evaluateVolumeDiscount(undefined as unknown as CartItem[], 5, 10)
        ).toThrow("Invalid volume discount parameters");
      });

      it("throws when thresholdQty is zero", () => {
        expect(() => evaluateVolumeDiscount([makeItem(5, 2)], 0, 10)).toThrow(
          "Invalid volume discount parameters"
        );
      });

      it("throws when thresholdQty is negative", () => {
        expect(() => evaluateVolumeDiscount([makeItem(5, 2)], -1, 10)).toThrow(
          "Invalid volume discount parameters"
        );
      });

      it("throws when discountPercent is negative", () => {
        expect(() => evaluateVolumeDiscount([makeItem(5, 2)], 5, -1)).toThrow(
          "Invalid volume discount parameters"
        );
      });
    });

    describe("no qualifying items", () => {
      it("returns volume-none for an empty cart", () => {
        const result: PromotionResult = evaluateVolumeDiscount([], 5, 10);
        expect(result).toEqual({
          promotionId: "volume-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "No items meet the volume threshold"
        });
      });

      it("returns volume-none when every item is below the threshold", () => {
        const result = evaluateVolumeDiscount(
          [makeItem(1, 50), makeItem(4, 20)],
          5,
          10
        );
        expect(result.promotionId).toBe("volume-none");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("No items meet the volume threshold");
      });

      it("never qualifies items with quantity zero", () => {
        const result = evaluateVolumeDiscount([makeItem(0, 100)], 1, 10);
        expect(result.promotionId).toBe("volume-none");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("qualifying items", () => {
      it("sums spend only over items at or above the threshold", () => {
        const items = [
          makeItem(5, 2, "a"), // qualifies: 10
          makeItem(4, 100, "b"), // below threshold, excluded
          makeItem(10, 3, "c") // qualifies: 30
        ];
        const result = evaluateVolumeDiscount(items, 5, 10);
        expect(result.discountAmount).toBeCloseTo(4);
        expect(result.promotionId).toBe("volume-5");
        expect(result.message).toBe(
          "Volume discount of 10% applied for quantities >= 5"
        );
      });

      it("includes an item whose quantity equals the threshold exactly", () => {
        const result = evaluateVolumeDiscount([makeItem(3, 20)], 3, 50);
        expect(result.promotionId).toBe("volume-3");
        expect(result.discountAmount).toBeCloseTo(30);
      });

      it("always returns freeShipping false and an empty freeItemIds", () => {
        const result = evaluateVolumeDiscount([makeItem(10, 10)], 5, 10);
        expect(result.freeShipping).toBe(false);
        expect(result.freeItemIds).toEqual([]);
      });

      it("returns a zero discount amount when discountPercent is zero", () => {
        const result = evaluateVolumeDiscount([makeItem(10, 10)], 5, 0);
        expect(result.promotionId).toBe("volume-5");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe(
          "Volume discount of 0% applied for quantities >= 5"
        );
      });

      it("returns a zero discount amount when qualifying items are free", () => {
        const result = evaluateVolumeDiscount([makeItem(10, 0)], 5, 25);
        expect(result.promotionId).toBe("volume-5");
        expect(result.discountAmount).toBe(0);
      });

      it("applies the percentage to the combined qualifying spend", () => {
        const result = evaluateVolumeDiscount(
          [makeItem(6, 10), makeItem(7, 10)],
          5,
          20
        );
        // spend = 60 + 70 = 130, 20% = 26
        expect(result.discountAmount).toBeCloseTo(26);
      });

      it("handles fractional prices and percentages", () => {
        const result = evaluateVolumeDiscount([makeItem(2, 9.99)], 1, 12.5);
        // spend = 19.98, 12.5% = 2.4975
        expect(result.discountAmount).toBeCloseTo(2.4975, 10);
      });
    });
  });

  describe("checkVolumeThreshold", () => {
    describe("parameter validation", () => {
      it("throws when threshold is zero", () => {
        expect(() => checkVolumeThreshold(5, 0)).toThrow(
          "Threshold must be positive"
        );
      });

      it("throws when threshold is negative", () => {
        expect(() => checkVolumeThreshold(5, -2)).toThrow(
          "Threshold must be positive"
        );
      });
    });

    it("returns true when quantity is above the threshold", () => {
      expect(checkVolumeThreshold(10, 5)).toBe(true);
    });

    it("returns true when quantity equals the threshold", () => {
      expect(checkVolumeThreshold(5, 5)).toBe(true);
    });

    it("returns false when quantity is below the threshold", () => {
      expect(checkVolumeThreshold(4, 5)).toBe(false);
    });

    it("returns false for zero quantity against a positive threshold", () => {
      expect(checkVolumeThreshold(0, 1)).toBe(false);
    });

    it("returns true for a fractional threshold that the quantity meets", () => {
      expect(checkVolumeThreshold(2, 1.5)).toBe(true);
    });
  });

  describe("calculateVolumeSavings", () => {
    describe("parameter validation", () => {
      it("throws when spend is negative", () => {
        expect(() => calculateVolumeSavings(-1, 10)).toThrow(
          "Spend and discount percent must be non-negative"
        );
      });

      it("throws when discountPercent is negative", () => {
        expect(() => calculateVolumeSavings(100, -5)).toThrow(
          "Spend and discount percent must be non-negative"
        );
      });
    });

    it("accepts zero spend and zero discount", () => {
      expect(calculateVolumeSavings(0, 0)).toBe(0);
    });

    it("returns zero when discountPercent is zero", () => {
      expect(calculateVolumeSavings(250, 0)).toBe(0);
    });

    it("returns zero when spend is zero", () => {
      expect(calculateVolumeSavings(0, 15)).toBe(0);
    });

    it("computes the percentage of spend", () => {
      expect(calculateVolumeSavings(200, 15)).toBeCloseTo(30);
    });

    it("handles fractional percentages", () => {
      expect(calculateVolumeSavings(80, 12.5)).toBeCloseTo(10);
    });

    it("returns the full spend when discountPercent is 100", () => {
      expect(calculateVolumeSavings(42, 100)).toBeCloseTo(42);
    });
  });
});
