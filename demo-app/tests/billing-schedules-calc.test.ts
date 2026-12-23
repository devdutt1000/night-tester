import { describe, it, expect } from "vitest";
import {
  calculateScheduleTotal,
  splitScheduleAmount,
  validateScheduleTerms
} from "../src/billing-schedules-calc.js";

describe("billing-schedules-calc", () => {
  describe("calculateScheduleTotal", () => {
    it("calculates schedule total correctly with constant amounts", () => {
      expect(calculateScheduleTotal(100, 5, 1)).toBe(500);
      expect(calculateScheduleTotal(1000, 1, 1)).toBe(1000);
    });

    it("calculates schedule total correctly with compounding step multiplier", () => {
      // base=100, occurrences=3, stepMultiplier=1.1
      // i=0: total = 100, current = 110 (round(100 * 1.1))
      // i=1: total = 100 + 110 = 210, current = 121 (round(110 * 1.1))
      // i=2: total = 210 + 121 = 331, current = 133 (round(121 * 1.1))
      expect(calculateScheduleTotal(100, 3, 1.1)).toBe(331);
    });

    it("handles zero base amount correctly", () => {
      expect(calculateScheduleTotal(0, 4, 1.5)).toBe(0);
    });

    it("throws an error when baseAmountCents is negative", () => {
      expect(() => calculateScheduleTotal(-1, 5, 1)).toThrowError(
        "Invalid parameters for schedule total calculation"
      );
    });

    it("throws an error when occurrences is zero or negative", () => {
      expect(() => calculateScheduleTotal(100, 0, 1)).toThrowError(
        "Invalid parameters for schedule total calculation"
      );
      expect(() => calculateScheduleTotal(100, -2, 1)).toThrowError(
        "Invalid parameters for schedule total calculation"
      );
    });

    it("throws an error when stepMultiplier is negative", () => {
      expect(() => calculateScheduleTotal(100, 5, -0.5)).toThrowError(
        "Invalid parameters for schedule total calculation"
      );
    });
  });

  describe("splitScheduleAmount", () => {
    it("splits evenly divisible total amount correctly", () => {
      expect(splitScheduleAmount(100, 4)).toEqual([25, 25, 25, 25]);
      expect(splitScheduleAmount(300, 3)).toEqual([100, 100, 100]);
    });

    it("splits total amount with remainders correctly distributing extra cents", () => {
      expect(splitScheduleAmount(10, 3)).toEqual([4, 3, 3]);
      expect(splitScheduleAmount(100, 3)).toEqual([34, 33, 33]);
    });

    it("splits single installment correctly", () => {
      expect(splitScheduleAmount(500, 1)).toEqual([500]);
    });

    it("throws an error when totalCents is zero or negative", () => {
      expect(() => splitScheduleAmount(0, 3)).toThrowError(
        "Total and installments must be positive"
      );
      expect(() => splitScheduleAmount(-100, 3)).toThrowError(
        "Total and installments must be positive"
      );
    });

    it("throws an error when installments is zero or negative", () => {
      expect(() => splitScheduleAmount(100, 0)).toThrowError(
        "Total and installments must be positive"
      );
      expect(() => splitScheduleAmount(100, -2)).toThrowError(
        "Total and installments must be positive"
      );
    });
  });

  describe("validateScheduleTerms", () => {
    it("returns true for valid installments and intervalDays", () => {
      expect(validateScheduleTerms(1, 1)).toBe(true);
      expect(validateScheduleTerms(12, 30)).toBe(true);
      expect(validateScheduleTerms(120, 365)).toBe(true);
    });

    it("throws an error when installments is out of bounds (< 1 or > 120)", () => {
      expect(() => validateScheduleTerms(0, 30)).toThrowError(
        "Installments must be between 1 and 120"
      );
      expect(() => validateScheduleTerms(121, 30)).toThrowError(
        "Installments must be between 1 and 120"
      );
      expect(() => validateScheduleTerms(-5, 30)).toThrowError(
        "Installments must be between 1 and 120"
      );
    });

    it("throws an error when intervalDays is out of bounds (< 1 or > 365)", () => {
      expect(() => validateScheduleTerms(12, 0)).toThrowError(
        "Interval days must be between 1 and 365"
      );
      expect(() => validateScheduleTerms(12, 366)).toThrowError(
        "Interval days must be between 1 and 365"
      );
      expect(() => validateScheduleTerms(12, -10)).toThrowError(
        "Interval days must be between 1 and 365"
      );
    });
  });
});
