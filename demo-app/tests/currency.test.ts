import { describe, it, expect } from "vitest";
import {
  getSupportedCurrencies,
  formatCurrencyAmount,
  parseCurrencySymbol,
  validateCurrencyCode,
  CurrencyInfo
} from "../src/currency.js";

describe("currency", () => {
  describe("getSupportedCurrencies", () => {
    it("returns all supported currencies with correct structure", () => {
      const currencies = getSupportedCurrencies();
      expect(currencies).toEqual([
        { code: 'USD', symbol: '$', decimalPlaces: 2 },
        { code: 'EUR', symbol: '€', decimalPlaces: 2 },
        { code: 'GBP', symbol: '£', decimalPlaces: 2 },
        { code: 'JPY', symbol: '¥', decimalPlaces: 0 }
      ]);
      expect(currencies).toBeInstanceOf(Array);
    });
  });

  describe("formatCurrencyAmount", () => {
    it("formats valid currency amounts correctly with decimals", () => {
      expect(formatCurrencyAmount(123.456, "USD")).toBe("$123.46");
      expect(formatCurrencyAmount(10, "EUR")).toBe("€10.00");
      expect(formatCurrencyAmount(99.9, "GBP")).toBe("£99.90");
    });

    it("formats currencies with zero decimal places correctly", () => {
      expect(formatCurrencyAmount(1234.56, "JPY")).toBe("¥1235");
      expect(formatCurrencyAmount(100, "JPY")).toBe("¥100");
    });

    it("handles lowercase currency codes", () => {
      expect(formatCurrencyAmount(50, "usd")).toBe("$50.00");
      expect(formatCurrencyAmount(50, "jpy")).toBe("¥50");
    });

    it("throws an error for unsupported currency code", () => {
      expect(() => formatCurrencyAmount(100, "XYZ")).toThrowError(
        "Unsupported currency code: XYZ"
      );
    });
  });

  describe("parseCurrencySymbol", () => {
    it("parses valid currency symbols correctly", () => {
      expect(parseCurrencySymbol("$")).toBe("USD");
      expect(parseCurrencySymbol("€")).toBe("EUR");
      expect(parseCurrencySymbol("£")).toBe("GBP");
      expect(parseCurrencySymbol("¥")).toBe("JPY");
    });

    it("trims whitespace around currency symbols", () => {
      expect(parseCurrencySymbol(" $ ")).toBe("USD");
      expect(parseCurrencySymbol("\t€\n")).toBe("EUR");
    });

    it("throws an error for unknown currency symbols", () => {
      expect(() => parseCurrencySymbol("$")).not.toThrow();
      expect(() => parseCurrencySymbol("?")).toThrowError("Unknown currency symbol: ?");
      expect(() => parseCurrencySymbol("")).toThrowError("Unknown currency symbol: ");
    });
  });

  describe("validateCurrencyCode", () => {
    it("returns true for valid currency codes (case-insensitive and trimmed)", () => {
      expect(validateCurrencyCode("USD")).toBe(true);
      expect(validateCurrencyCode("eur")).toBe(true);
      expect(validateCurrencyCode("  GBP  ")).toBe(true);
      expect(validateCurrencyCode("jpy")).toBe(true);
    });

    it("returns false for invalid or unsupported currency codes", () => {
      expect(validateCurrencyCode("XYZ")).toBe(false);
      expect(validateCurrencyCode("US")).toBe(false);
      expect(validateCurrencyCode("")).toBe(false);
    });

    it("returns false for non-string or null/undefined inputs", () => {
      // @ts-ignore
      expect(validateCurrencyCode(null)).toBe(false);
      // @ts-ignore
      expect(validateCurrencyCode(undefined)).toBe(false);
      // @ts-ignore
      expect(validateCurrencyCode(123)).toBe(false);
      // @ts-ignore
      expect(validateCurrencyCode({})).toBe(false);
    });
  });
});
