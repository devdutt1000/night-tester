import { describe, it, expect } from "vitest";
import {
  evaluateTimeOfDayBonus,
  validateTimeRange,
  calculateTimeRemainingInWindow
} from "../src/promotions-time-of-day.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-time-of-day", () => {
  // Explicit UTC timestamps keep comparisons independent of the local timezone.
  const HAPPY_START = "2026-12-23T16:00:00Z";
  const HAPPY_END = "2026-12-23T18:00:00Z";
  const INSIDE = "2026-12-23T17:00:00Z";

  describe("evaluateTimeOfDayBonus", () => {
    describe("parameter validation", () => {
      it("throws when currentTimeString is empty", () => {
        expect(() =>
          evaluateTimeOfDayBonus("", HAPPY_START, HAPPY_END, 5)
        ).toThrow("Invalid time of day parameters");
      });

      it("throws when happyHourStart is empty", () => {
        expect(() =>
          evaluateTimeOfDayBonus(INSIDE, "", HAPPY_END, 5)
        ).toThrow("Invalid time of day parameters");
      });

      it("throws when happyHourEnd is empty", () => {
        expect(() =>
          evaluateTimeOfDayBonus(INSIDE, HAPPY_START, "", 5)
        ).toThrow("Invalid time of day parameters");
      });

      it("throws when bonusDiscount is negative", () => {
        expect(() =>
          evaluateTimeOfDayBonus(INSIDE, HAPPY_START, HAPPY_END, -1)
        ).toThrow("Invalid time of day parameters");
      });

      it("accepts a zero bonusDiscount without throwing", () => {
        const result = evaluateTimeOfDayBonus(INSIDE, HAPPY_START, HAPPY_END, 0);
        expect(result.promotionId).toBe("happy-hour-bonus");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("date validation", () => {
      it("throws 'Invalid date format' when currentTimeString is not a date", () => {
        expect(() =>
          evaluateTimeOfDayBonus("not-a-date", HAPPY_START, HAPPY_END, 5)
        ).toThrow("Invalid date format");
      });

      it("throws 'Invalid date format' when happyHourStart is not a date", () => {
        expect(() =>
          evaluateTimeOfDayBonus(INSIDE, "not-a-date", HAPPY_END, 5)
        ).toThrow("Invalid date format");
      });

      it("throws 'Invalid date format' when happyHourEnd is not a date", () => {
        expect(() =>
          evaluateTimeOfDayBonus(INSIDE, HAPPY_START, "not-a-date", 5)
        ).toThrow("Invalid date format");
      });
    });

    describe("happy hour window", () => {
      it("returns happy-hour-none when current time is before the window", () => {
        const result = evaluateTimeOfDayBonus("2026-12-23T15:59:59Z", HAPPY_START, HAPPY_END, 5);
        expect(result).toEqual({
          promotionId: "happy-hour-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Outside happy hour window"
        } satisfies PromotionResult);
      });

      it("returns happy-hour-none when current time is after the window", () => {
        const result = evaluateTimeOfDayBonus("2026-12-23T18:00:01Z", HAPPY_START, HAPPY_END, 5);
        expect(result.promotionId).toBe("happy-hour-none");
        expect(result.discountAmount).toBe(0);
        expect(result.freeShipping).toBe(false);
        expect(result.message).toBe("Outside happy hour window");
      });

      it("applies the bonus at the window start (inclusive)", () => {
        const result = evaluateTimeOfDayBonus(HAPPY_START, HAPPY_START, HAPPY_END, 5);
        expect(result.promotionId).toBe("happy-hour-bonus");
      });

      it("applies the bonus at the window end (inclusive)", () => {
        const result = evaluateTimeOfDayBonus(HAPPY_END, HAPPY_START, HAPPY_END, 5);
        expect(result.promotionId).toBe("happy-hour-bonus");
      });

      it("applies the bonus when start and end are the same instant matching current time", () => {
        const result = evaluateTimeOfDayBonus(INSIDE, INSIDE, INSIDE, 5);
        expect(result.promotionId).toBe("happy-hour-bonus");
        expect(result.discountAmount).toBe(5);
      });
    });

    describe("applied result", () => {
      it("returns the full applied result shape", () => {
        const result = evaluateTimeOfDayBonus(INSIDE, HAPPY_START, HAPPY_END, 7.5);
        expect(result).toEqual({
          promotionId: "happy-hour-bonus",
          discountAmount: 7.5,
          freeShipping: false,
          freeItemIds: [],
          message: "Happy hour time of day bonus applied"
        });
      });
    });
  });

  describe("validateTimeRange", () => {
    it("throws 'Invalid date format' when start is not a date", () => {
      expect(() => validateTimeRange("not-a-date", HAPPY_END)).toThrow("Invalid date format");
    });

    it("throws 'Invalid date format' when end is not a date", () => {
      expect(() => validateTimeRange(HAPPY_START, "not-a-date")).toThrow("Invalid date format");
    });

    it("returns true when start is before end", () => {
      expect(validateTimeRange(HAPPY_START, HAPPY_END)).toBe(true);
    });

    it("returns false when start equals end", () => {
      expect(validateTimeRange(INSIDE, INSIDE)).toBe(false);
    });

    it("returns false when start is after end", () => {
      expect(validateTimeRange(HAPPY_END, HAPPY_START)).toBe(false);
    });
  });

  describe("calculateTimeRemainingInWindow", () => {
    it("throws 'Invalid date format' when currentTimeString is not a date", () => {
      expect(() =>
        calculateTimeRemainingInWindow("not-a-date", HAPPY_END)
      ).toThrow("Invalid date format");
    });

    it("throws 'Invalid date format' when endTimeString is empty", () => {
      expect(() =>
        calculateTimeRemainingInWindow(INSIDE, "")
      ).toThrow("Invalid date format");
    });

    it("returns the remaining milliseconds until the end time", () => {
      expect(calculateTimeRemainingInWindow(INSIDE, HAPPY_END)).toBe(60 * 60 * 1000);
    });

    it("returns zero when current time equals the end time", () => {
      expect(calculateTimeRemainingInWindow(HAPPY_END, HAPPY_END)).toBe(0);
    });

    it("clamps to zero when current time is past the end time", () => {
      expect(calculateTimeRemainingInWindow("2026-12-23T19:00:00Z", HAPPY_END)).toBe(0);
    });
  });
});
