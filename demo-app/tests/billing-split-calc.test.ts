import { describe, it, expect } from "vitest";
import {
  validateBillingCurrencyPrecision,
  computePercentageSplit,
  formatPercentageSplitSummary,
} from "../src/billing-split-calc.js";

describe("billing-split-calc", () => {
  describe("validateBillingCurrencyPrecision", () => {
    it("returns true for integer amount in cents", () => {
      expect(validateBillingCurrencyPrecision(100)).toBe(true);
      expect(validateBillingCurrencyPrecision(0)).toBe(true);
      expect(validateBillingCurrencyPrecision(-50)).toBe(true);
    });

    it("throws an error when amount in cents is not an integer", () => {
      expect(() => validateBillingCurrencyPrecision(10.5)).toThrowError(
        "Amount in cents must be an integer"
      );
      expect(() => validateBillingCurrencyPrecision(NaN)).toThrowError(
        "Amount in cents must be an integer"
      );
      expect(() => validateBillingCurrencyPrecision(Infinity)).toThrowError(
        "Amount in cents must be an integer"
      );
    });
  });

  describe("computePercentageSplit", () => {
    it("correctly computes percentage split for valid inputs", () => {
      const result = computePercentageSplit(1000, 50);
      expect(result).toEqual({ primaryCents: 500, remainderCents: 500 });
    });

    it("handles rounding correctly", () => {
      const result = computePercentageSplit(100, 33.33);
      expect(result).toEqual({ primaryCents: 33, remainderCents: 67 });
    });

    it("throws an error for negative totalCents", () => {
      expect(() => computePercentageSplit(-1, 50)).toThrowError(
        "Invalid percentage split parameters"
      );
    });

    it("throws an error for percentage less than 0", () => {
      expect(() => computePercentageSplit(1000, -0.1)).toThrowError(
        "Invalid percentage split parameters"
      );
    });

    it("throws an error for percentage greater than 100", () => {
      expect(() => computePercentageSplit(1000, 100.1)).toThrowError(
        "Invalid percentage split parameters"
      );
    });

    it("throws an error when totalCents is not an integer", () => {
      expect(() => computePercentageSplit(100.5, 50)).toThrowError(
        "Amount in cents must be an integer"
      );
    });
  });

  describe("formatPercentageSplitSummary", () => {
    it("formats the split summary string correctly", () => {
      const summary = formatPercentageSplitSummary(50, 500, 500);
      expect(summary).toBe("Split at 50%: primary $5.00, remainder $5.00");
    });

    it("formats fractional cents or amounts correctly with two decimal places", () => {
      const summary = formatPercentageSplitSummary(33.33, 33, 67);
      expect(summary).toBe("Split at 33.33%: primary $0.33, remainder $0.67");
    });
  });
});
