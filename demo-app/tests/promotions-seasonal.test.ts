import { describe, it, expect } from "vitest";
import {
  evaluateSeasonalPromotion,
  validateSeasonDates,
  calculateSeasonalSavings
} from "../src/promotions-seasonal.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-seasonal", () => {
  // Date-only ISO strings are parsed the same way on both sides, so the
  // window comparison is consistent regardless of local timezone.
  const SEASON_START = "2026-12-01";
  const SEASON_END = "2026-12-31";
  const INSIDE = "2026-12-23";

  describe("evaluateSeasonalPromotion", () => {
    describe("parameter validation", () => {
      it("throws when todayString is empty", () => {
        expect(() =>
          evaluateSeasonalPromotion("", SEASON_START, SEASON_END, 10, 100)
        ).toThrow("Invalid seasonal promotion parameters");
      });

      it("throws when seasonStart is empty", () => {
        expect(() =>
          evaluateSeasonalPromotion(INSIDE, "", SEASON_END, 10, 100)
        ).toThrow("Invalid seasonal promotion parameters");
      });

      it("throws when seasonEnd is empty", () => {
        expect(() =>
          evaluateSeasonalPromotion(INSIDE, SEASON_START, "", 10, 100)
        ).toThrow("Invalid seasonal promotion parameters");
      });

      it("throws when seasonalDiscountPercent is negative", () => {
        expect(() =>
          evaluateSeasonalPromotion(INSIDE, SEASON_START, SEASON_END, -1, 100)
        ).toThrow("Invalid seasonal promotion parameters");
      });

      it("throws when subtotal is negative", () => {
        expect(() =>
          evaluateSeasonalPromotion(INSIDE, SEASON_START, SEASON_END, 10, -0.01)
        ).toThrow("Invalid seasonal promotion parameters");
      });

      it("accepts zero discountPercent and zero subtotal without throwing", () => {
        const result = evaluateSeasonalPromotion(INSIDE, SEASON_START, SEASON_END, 0, 0);
        expect(result.promotionId).toBe("seasonal-applied");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("date validation", () => {
      it("throws 'Invalid date format' when todayString is not a date", () => {
        expect(() =>
          evaluateSeasonalPromotion("not-a-date", SEASON_START, SEASON_END, 10, 100)
        ).toThrow("Invalid date format");
      });

      it("throws 'Invalid date format' when seasonStart is not a date", () => {
        expect(() =>
          evaluateSeasonalPromotion(INSIDE, "not-a-date", SEASON_END, 10, 100)
        ).toThrow("Invalid date format");
      });

      it("throws 'Invalid date format' when seasonEnd is not a date", () => {
        expect(() =>
          evaluateSeasonalPromotion(INSIDE, SEASON_START, "not-a-date", 10, 100)
        ).toThrow("Invalid date format");
      });
    });

    describe("season window", () => {
      it("returns seasonal-none when today is before the season start", () => {
        const result = evaluateSeasonalPromotion("2026-11-30", SEASON_START, SEASON_END, 10, 100);
        expect(result).toEqual({
          promotionId: "seasonal-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Outside seasonal promotion window"
        } satisfies PromotionResult);
      });

      it("returns seasonal-none when today is after the season end", () => {
        const result = evaluateSeasonalPromotion("2027-01-01", SEASON_START, SEASON_END, 10, 100);
        expect(result.promotionId).toBe("seasonal-none");
        expect(result.discountAmount).toBe(0);
        expect(result.freeShipping).toBe(false);
        expect(result.message).toBe("Outside seasonal promotion window");
      });

      it("applies the promotion on the season start date (inclusive)", () => {
        const result = evaluateSeasonalPromotion(SEASON_START, SEASON_START, SEASON_END, 10, 100);
        expect(result.promotionId).toBe("seasonal-applied");
      });

      it("applies the promotion on the season end date (inclusive)", () => {
        const result = evaluateSeasonalPromotion(SEASON_END, SEASON_START, SEASON_END, 10, 100);
        expect(result.promotionId).toBe("seasonal-applied");
      });

      it("applies the promotion when the season is a single day matching today", () => {
        const result = evaluateSeasonalPromotion(INSIDE, INSIDE, INSIDE, 10, 100);
        expect(result.promotionId).toBe("seasonal-applied");
        expect(result.discountAmount).toBe(10);
      });
    });

    describe("applied result", () => {
      it("returns the full applied result shape with free shipping", () => {
        const result = evaluateSeasonalPromotion(INSIDE, SEASON_START, SEASON_END, 10, 250);
        expect(result).toEqual({
          promotionId: "seasonal-applied",
          discountAmount: 25,
          freeShipping: true,
          freeItemIds: [],
          message: "Seasonal promotion discount of 10% applied"
        });
      });

      it("computes a fractional discount amount from subtotal and percent", () => {
        const result = evaluateSeasonalPromotion(INSIDE, SEASON_START, SEASON_END, 15, 19.99);
        expect(result.discountAmount).toBeCloseTo(2.9985, 4);
      });

      it("reports a zero discount with zero percent while still applying free shipping", () => {
        const result = evaluateSeasonalPromotion(INSIDE, SEASON_START, SEASON_END, 0, 100);
        expect(result.promotionId).toBe("seasonal-applied");
        expect(result.discountAmount).toBe(0);
        expect(result.freeShipping).toBe(true);
        expect(result.message).toBe("Seasonal promotion discount of 0% applied");
      });

      it("returns zero discount when subtotal is zero", () => {
        const result = evaluateSeasonalPromotion(INSIDE, SEASON_START, SEASON_END, 20, 0);
        expect(result.promotionId).toBe("seasonal-applied");
        expect(result.discountAmount).toBe(0);
      });
    });
  });

  describe("validateSeasonDates", () => {
    it("throws 'Invalid date format' when start is not a date", () => {
      expect(() => validateSeasonDates("not-a-date", SEASON_END)).toThrow("Invalid date format");
    });

    it("throws 'Invalid date format' when end is not a date", () => {
      expect(() => validateSeasonDates(SEASON_START, "not-a-date")).toThrow("Invalid date format");
    });

    it("returns true when start is before end", () => {
      expect(validateSeasonDates(SEASON_START, SEASON_END)).toBe(true);
    });

    it("returns true when start equals end", () => {
      expect(validateSeasonDates(INSIDE, INSIDE)).toBe(true);
    });

    it("returns false when start is after end", () => {
      expect(validateSeasonDates(SEASON_END, SEASON_START)).toBe(false);
    });
  });

  describe("calculateSeasonalSavings", () => {
    it("computes the percentage of the subtotal", () => {
      expect(calculateSeasonalSavings(200, 10)).toBe(20);
    });

    it("returns zero when the subtotal is zero", () => {
      expect(calculateSeasonalSavings(0, 25)).toBe(0);
    });

    it("returns zero when the percent is zero", () => {
      expect(calculateSeasonalSavings(100, 0)).toBe(0);
    });

    it("handles fractional percentages", () => {
      expect(calculateSeasonalSavings(80, 12.5)).toBe(10);
    });

    it("throws when subtotal is negative", () => {
      expect(() => calculateSeasonalSavings(-1, 10)).toThrow("Invalid subtotal or percent");
    });

    it("throws when percent is negative", () => {
      expect(() => calculateSeasonalSavings(100, -5)).toThrow("Invalid subtotal or percent");
    });
  });
});
