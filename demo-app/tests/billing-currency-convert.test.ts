import { describe, it, expect } from "vitest";
import {
  calculateCurrencyConversion,
  validateCurrencyCode,
  formatCurrencyDisplay,
} from "../src/billing-currency-convert.js";

describe("billing-currency-convert", () => {
  describe("calculateCurrencyConversion", () => {
    it("calculates positive currency conversion correctly and rounds", () => {
      expect(calculateCurrencyConversion(10050, 1.25)).toBe(12563);
      expect(calculateCurrencyConversion(100, 0.9)).toBe(90);
      expect(calculateCurrencyConversion(333, 3)).toBe(999);
    });

    it("throws an error when amountCents is negative", () => {
      expect(() => calculateCurrencyConversion(-1, 1.5)).toThrowError(
        "Amount and exchange rate must be positive"
      );
    });

    it("throws an error when exchangeRate is zero or negative", () => {
      expect(() => calculateCurrencyConversion(100, 0)).toThrowError(
        "Amount and exchange rate must be positive"
      );
      expect(() => calculateCurrencyConversion(100, -0.5)).toThrowError(
        "Amount and exchange rate must be positive"
      );
    });

    it("accepts zero amountCents with positive exchange rate", () => {
      expect(calculateCurrencyConversion(0, 1.5)).toBe(0);
    });
  });

  describe("validateCurrencyCode", () => {
    it("validates supported currency codes case-insensitively and returns true", () => {
      const supportedCodes = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "usd", "eur"];
      for (const code of supportedCodes) {
        expect(validateCurrencyCode(code)).toBe(true);
      }
    });

    it("throws an error for unsupported currency codes", () => {
      expect(() => validateCurrencyCode("XYZ")).toThrowError(
        "Unsupported currency code: XYZ"
      );
      expect(() => validateCurrencyCode("")).toThrowError(
        "Unsupported currency code: "
      );
    });
  });

  describe("formatCurrencyDisplay", () => {
    it("formats currency display correctly for valid codes", () => {
      expect(formatCurrencyDisplay(1234, "USD")).toBe("USD 12.34");
      expect(formatCurrencyDisplay(50, "EUR")).toBe("EUR 0.50");
      expect(formatCurrencyDisplay(100000, "JPY")).toBe("JPY 1000.00");
    });

    it("throws an error when formatCurrencyDisplay receives an unsupported currency code", () => {
      expect(() => formatCurrencyDisplay(100, "INVALID")).toThrowError(
        "Unsupported currency code: INVALID"
      );
    });
  });
});
