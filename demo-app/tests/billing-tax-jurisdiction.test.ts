import { describe, it, expect } from "vitest";
import {
  calculateTaxAmount,
  validateTaxId,
  determineTaxJurisdiction,
} from "../src/billing-tax-jurisdiction.js";

describe("billing-tax-jurisdiction", () => {
  describe("calculateTaxAmount", () => {
    it("calculates tax amount correctly", () => {
      expect(calculateTaxAmount(10000, 10)).toBe(1000);
      expect(calculateTaxAmount(1500, 7.5)).toBe(113); // Math.round(112.5) = 113
      expect(calculateTaxAmount(0, 20)).toBe(0);
    });

    it("throws an error when subtotalCents or taxRatePercentage is negative", () => {
      expect(() => calculateTaxAmount(-1, 10)).toThrow(
        "Subtotal and tax rate cannot be negative"
      );
      expect(() => calculateTaxAmount(100, -0.1)).toThrow(
        "Subtotal and tax rate cannot be negative"
      );
      expect(() => calculateTaxAmount(-100, -5)).toThrow(
        "Subtotal and tax rate cannot be negative"
      );
    });
  });

  describe("validateTaxId", () => {
    it("returns true for valid tax IDs", () => {
      expect(validateTaxId("12345")).toBe(true);
      expect(validateTaxId("ABC123456")).toBe(true);
    });

    it("throws an error for invalid tax IDs", () => {
      expect(() => validateTaxId("")).toThrow("Tax ID format is invalid");
      // @ts-ignore
      expect(() => validateTaxId(null)).toThrow("Tax ID format is invalid");
      // @ts-ignore
      expect(() => validateTaxId(undefined)).toThrow("Tax ID format is invalid");
      expect(() => validateTaxId("1234")).toThrow("Tax ID format is invalid");
      expect(() => validateTaxId("   ")).toThrow("Tax ID format is invalid");
      expect(() => validateTaxId("  12  ")).toThrow("Tax ID format is invalid");
    });
  });

  describe("determineTaxJurisdiction", () => {
    it("determines jurisdiction correctly without stateCode", () => {
      expect(determineTaxJurisdiction("CA")).toBe("CA");
      expect(determineTaxJurisdiction("GB")).toBe("GB");
    });

    it("determines jurisdiction correctly with stateCode", () => {
      expect(determineTaxJurisdiction("US", "NY")).toBe("US-NY");
      expect(determineTaxJurisdiction("CA", "ON")).toBe("CA-ON");
    });

    it("throws an error when countryCode is missing or invalid length", () => {
      // @ts-ignore
      expect(() => determineTaxJurisdiction(null as any)).toThrow(
        "Valid 2-letter country code required"
      );
      // @ts-ignore
      expect(() => determineTaxJurisdiction(undefined as any)).toThrow(
        "Valid 2-letter country code required"
      );
      expect(() => determineTaxJurisdiction("")).toThrow(
        "Valid 2-letter country code required"
      );
      expect(() => determineTaxJurisdiction("U")).toThrow(
        "Valid 2-letter country code required"
      );
      expect(() => determineTaxJurisdiction("USA")).toThrow(
        "Valid 2-letter country code required"
      );
    });

    it("throws an error when countryCode is US and stateCode is missing", () => {
      expect(() => determineTaxJurisdiction("US")).toThrow(
        "State code required for US tax jurisdiction"
      );
      // @ts-ignore
      expect(() => determineTaxJurisdiction("US", undefined)).toThrow(
        "State code required for US tax jurisdiction"
      );
      // @ts-ignore
      expect(() => determineTaxJurisdiction("US", "")).toThrow(
        "State code required for US tax jurisdiction"
      );
    });
  });
});
