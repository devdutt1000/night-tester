import { describe, it, expect } from "vitest";
import {
  evaluateTieredDiscount,
  getNextTierGap,
  validateTierSequence
} from "../src/promotions-tiered.js";
import { PromotionResult } from "../src/promotions-types.js";

type Tier = { threshold: number; discountPercent: number };

describe("promotions-tiered", () => {
  const tiers: Tier[] = [
    { threshold: 100, discountPercent: 5 },
    { threshold: 200, discountPercent: 10 },
    { threshold: 500, discountPercent: 20 }
  ];

  describe("evaluateTieredDiscount", () => {
    describe("parameter validation", () => {
      it("throws when subtotal is negative", () => {
        expect(() => evaluateTieredDiscount(-1, tiers)).toThrow(
          "Invalid subtotal or tiers"
        );
      });

      it("throws when tiers is undefined", () => {
        expect(() =>
          evaluateTieredDiscount(150, undefined as unknown as Tier[])
        ).toThrow("Invalid subtotal or tiers");
      });

      it("throws when tiers is null", () => {
        expect(() =>
          evaluateTieredDiscount(150, null as unknown as Tier[])
        ).toThrow("Invalid subtotal or tiers");
      });

      it("accepts a subtotal of zero", () => {
        const result: PromotionResult = evaluateTieredDiscount(0, tiers);
        expect(result.promotionId).toBe("tier-none");
      });
    });

    describe("tier selection", () => {
      it("returns tier-none when subtotal is below the lowest threshold", () => {
        const result = evaluateTieredDiscount(99.99, tiers);
        expect(result).toEqual({
          promotionId: "tier-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Subtotal does not reach lowest tier"
        });
      });

      it("returns tier-none when tiers is an empty array", () => {
        const result = evaluateTieredDiscount(1000, []);
        expect(result.promotionId).toBe("tier-none");
        expect(result.discountAmount).toBe(0);
      });

      it("applies the lowest tier when subtotal equals its threshold", () => {
        const result = evaluateTieredDiscount(100, tiers);
        expect(result.promotionId).toBe("tier-100");
        expect(result.discountAmount).toBe(5);
      });

      it("applies the highest qualifying tier when subtotal is between thresholds", () => {
        const result = evaluateTieredDiscount(350, tiers);
        expect(result.promotionId).toBe("tier-200");
        expect(result.discountAmount).toBe(35);
      });

      it("applies the top tier when subtotal exceeds every threshold", () => {
        const result = evaluateTieredDiscount(10000, tiers);
        expect(result.promotionId).toBe("tier-500");
        expect(result.discountAmount).toBe(2000);
      });

      it("selects the correct tier when input tiers are unsorted", () => {
        const unsorted: Tier[] = [
          { threshold: 500, discountPercent: 20 },
          { threshold: 100, discountPercent: 5 },
          { threshold: 200, discountPercent: 10 }
        ];
        const result = evaluateTieredDiscount(250, unsorted);
        expect(result.promotionId).toBe("tier-200");
        expect(result.discountAmount).toBe(25);
      });

      it("does not mutate the input tiers array", () => {
        const unsorted: Tier[] = [
          { threshold: 500, discountPercent: 20 },
          { threshold: 100, discountPercent: 5 }
        ];
        const snapshot = unsorted.map(t => ({ ...t }));
        evaluateTieredDiscount(600, unsorted);
        expect(unsorted).toEqual(snapshot);
      });
    });

    describe("result shape", () => {
      it("computes discountAmount as subtotal times percent divided by 100", () => {
        const result = evaluateTieredDiscount(250, [
          { threshold: 100, discountPercent: 12.5 }
        ]);
        expect(result.discountAmount).toBeCloseTo(31.25);
      });

      it("returns a zero discount when the matched tier has zero percent", () => {
        const result = evaluateTieredDiscount(300, [
          { threshold: 100, discountPercent: 0 }
        ]);
        expect(result.promotionId).toBe("tier-100");
        expect(result.discountAmount).toBe(0);
        expect(result.message).toBe("Tiered discount of 0% applied");
      });

      it("always returns an empty freeItemIds array for a matched tier", () => {
        const result = evaluateTieredDiscount(600, tiers);
        expect(result.freeItemIds).toEqual([]);
      });

      it("includes the discount percent in the message for a matched tier", () => {
        const result = evaluateTieredDiscount(250, tiers);
        expect(result.message).toBe("Tiered discount of 10% applied");
      });
    });

    describe("free shipping threshold", () => {
      it("does not grant free shipping at 19 percent", () => {
        const result = evaluateTieredDiscount(100, [
          { threshold: 100, discountPercent: 19 }
        ]);
        expect(result.freeShipping).toBe(false);
      });

      it("grants free shipping at exactly 20 percent", () => {
        const result = evaluateTieredDiscount(100, [
          { threshold: 100, discountPercent: 20 }
        ]);
        expect(result.freeShipping).toBe(true);
      });

      it("grants free shipping above 20 percent", () => {
        const result = evaluateTieredDiscount(600, tiers);
        expect(result.freeShipping).toBe(true);
      });

      it("never grants free shipping for tier-none", () => {
        const result = evaluateTieredDiscount(10, tiers);
        expect(result.freeShipping).toBe(false);
      });
    });
  });

  describe("getNextTierGap", () => {
    describe("parameter validation", () => {
      it("throws when subtotal is negative", () => {
        expect(() => getNextTierGap(-5, tiers)).toThrow("Invalid input");
      });

      it("throws when tiers is undefined", () => {
        expect(() =>
          getNextTierGap(50, undefined as unknown as Tier[])
        ).toThrow("Invalid input");
      });

      it("throws when tiers is null", () => {
        expect(() => getNextTierGap(50, null as unknown as Tier[])).toThrow(
          "Invalid input"
        );
      });
    });

    describe("gap calculation", () => {
      it("returns the distance to the lowest tier when subtotal is below all tiers", () => {
        expect(getNextTierGap(40, tiers)).toBe(60);
      });

      it("returns the distance to the next higher tier when between tiers", () => {
        expect(getNextTierGap(150, tiers)).toBe(50);
      });

      it("skips a tier whose threshold equals the subtotal", () => {
        expect(getNextTierGap(200, tiers)).toBe(300);
      });

      it("returns 0 when subtotal exceeds the highest threshold", () => {
        expect(getNextTierGap(1000, tiers)).toBe(0);
      });

      it("returns 0 when tiers is an empty array", () => {
        expect(getNextTierGap(50, [])).toBe(0);
      });

      it("finds the nearest higher tier when input tiers are unsorted", () => {
        const unsorted: Tier[] = [
          { threshold: 500, discountPercent: 20 },
          { threshold: 100, discountPercent: 5 },
          { threshold: 200, discountPercent: 10 }
        ];
        expect(getNextTierGap(120, unsorted)).toBe(80);
      });

      it("returns 0 for a zero subtotal when tiers is empty", () => {
        expect(getNextTierGap(0, [])).toBe(0);
      });

      it("does not mutate the input tiers array", () => {
        const unsorted: Tier[] = [
          { threshold: 500, discountPercent: 20 },
          { threshold: 100, discountPercent: 5 }
        ];
        const snapshot = unsorted.map(t => ({ ...t }));
        getNextTierGap(10, unsorted);
        expect(unsorted).toEqual(snapshot);
      });
    });
  });

  describe("validateTierSequence", () => {
    describe("trivial inputs", () => {
      it("returns true for an empty array", () => {
        expect(validateTierSequence([])).toBe(true);
      });

      it("returns true for a single tier", () => {
        expect(validateTierSequence([{ threshold: 10, discountPercent: 5 }])).toBe(
          true
        );
      });

      it("returns true when tiers is undefined", () => {
        expect(validateTierSequence(undefined as unknown as Tier[])).toBe(true);
      });

      it("returns true when tiers is null", () => {
        expect(validateTierSequence(null as unknown as Tier[])).toBe(true);
      });
    });

    describe("ordering checks", () => {
      it("returns true for strictly ascending thresholds and discounts", () => {
        expect(validateTierSequence(tiers)).toBe(true);
      });

      it("returns false when two thresholds are equal", () => {
        expect(
          validateTierSequence([
            { threshold: 100, discountPercent: 5 },
            { threshold: 100, discountPercent: 10 }
          ])
        ).toBe(false);
      });

      it("returns false when thresholds are descending", () => {
        expect(
          validateTierSequence([
            { threshold: 200, discountPercent: 5 },
            { threshold: 100, discountPercent: 10 }
          ])
        ).toBe(false);
      });

      it("returns false when two discount percents are equal", () => {
        expect(
          validateTierSequence([
            { threshold: 100, discountPercent: 10 },
            { threshold: 200, discountPercent: 10 }
          ])
        ).toBe(false);
      });

      it("returns false when discount percents are descending", () => {
        expect(
          validateTierSequence([
            { threshold: 100, discountPercent: 15 },
            { threshold: 200, discountPercent: 10 }
          ])
        ).toBe(false);
      });

      it("returns false when the array is unsorted", () => {
        expect(
          validateTierSequence([
            { threshold: 500, discountPercent: 20 },
            { threshold: 100, discountPercent: 5 }
          ])
        ).toBe(false);
      });

      it("returns false when only a later adjacent pair is out of order", () => {
        expect(
          validateTierSequence([
            { threshold: 100, discountPercent: 5 },
            { threshold: 200, discountPercent: 10 },
            { threshold: 150, discountPercent: 15 }
          ])
        ).toBe(false);
      });
    });
  });
});
