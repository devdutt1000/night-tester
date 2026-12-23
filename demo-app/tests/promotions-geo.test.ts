import { describe, it, expect } from "vitest";
import {
  evaluateGeographicRestriction,
  validateCountryCode,
  filterAllowedCountries
} from "../src/promotions-geo.js";
import { PromotionResult } from "../src/promotions-types.js";

describe("promotions-geo", () => {
  const makeResult = (overrides: Partial<PromotionResult> = {}): PromotionResult => ({
    promotionId: "promo-1",
    discountAmount: 15,
    freeShipping: true,
    freeItemIds: ["item-1"],
    message: "Spring sale",
    ...overrides
  });

  describe("evaluateGeographicRestriction", () => {
    describe("parameter validation", () => {
      it("throws when countryCode is empty", () => {
        expect(() =>
          evaluateGeographicRestriction("", ["US"], makeResult())
        ).toThrow("Invalid geographic restriction parameters");
      });

      it("throws when countryCode is undefined", () => {
        expect(() =>
          evaluateGeographicRestriction(undefined as unknown as string, ["US"], makeResult())
        ).toThrow("Invalid geographic restriction parameters");
      });

      it("throws when allowedCountries is missing", () => {
        expect(() =>
          evaluateGeographicRestriction("US", undefined as unknown as string[], makeResult())
        ).toThrow("Invalid geographic restriction parameters");
      });

      it("throws when result is missing", () => {
        expect(() =>
          evaluateGeographicRestriction("US", ["US"], undefined as unknown as PromotionResult)
        ).toThrow("Invalid geographic restriction parameters");
      });

      it("does not throw for an empty allowedCountries array", () => {
        expect(() =>
          evaluateGeographicRestriction("US", [], makeResult())
        ).not.toThrow();
      });
    });

    describe("allowed regions", () => {
      it("returns the original result object when the country is allowed", () => {
        const result = makeResult();
        const returned = evaluateGeographicRestriction("US", ["US", "CA"], result);
        expect(returned).toBe(result);
      });

      it("matches case-insensitively on the country code", () => {
        const result = makeResult();
        expect(evaluateGeographicRestriction("us", ["US"], result)).toBe(result);
      });

      it("matches case-insensitively on the allowed list", () => {
        const result = makeResult();
        expect(evaluateGeographicRestriction("US", ["us"], result)).toBe(result);
      });

      it("trims whitespace from the country code and the allowed list", () => {
        const result = makeResult();
        expect(
          evaluateGeographicRestriction("  de ", [" fr", "DE  "], result)
        ).toBe(result);
      });
    });

    describe("restricted regions", () => {
      it("returns a geo-restricted result when the country is not allowed", () => {
        const returned = evaluateGeographicRestriction("DE", ["US", "CA"], makeResult());
        expect(returned).toEqual({
          promotionId: "geo-restricted",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Promotion not available in your region"
        });
      });

      it("does not return the original result when restricted", () => {
        const result = makeResult();
        expect(evaluateGeographicRestriction("DE", ["US"], result)).not.toBe(result);
      });

      it("restricts every country when the allowed list is empty", () => {
        const returned = evaluateGeographicRestriction("US", [], makeResult());
        expect(returned.promotionId).toBe("geo-restricted");
      });

      it("does not match a partial country code", () => {
        const returned = evaluateGeographicRestriction("U", ["US"], makeResult());
        expect(returned.promotionId).toBe("geo-restricted");
      });

      it("treats a whitespace-only country code as not allowed", () => {
        const returned = evaluateGeographicRestriction("   ", ["US"], makeResult());
        expect(returned.promotionId).toBe("geo-restricted");
      });
    });
  });

  describe("validateCountryCode", () => {
    it("returns false for an empty string", () => {
      expect(validateCountryCode("")).toBe(false);
    });

    it("returns false for an undefined code", () => {
      expect(validateCountryCode(undefined as unknown as string)).toBe(false);
    });

    it("returns true for a valid two-letter uppercase code", () => {
      expect(validateCountryCode("US")).toBe(true);
    });

    it("returns true for a lowercase code, since it is uppercased first", () => {
      expect(validateCountryCode("us")).toBe(true);
    });

    it("trims surrounding whitespace before validating", () => {
      expect(validateCountryCode("  gb  ")).toBe(true);
    });

    it("returns false for a three-letter code", () => {
      expect(validateCountryCode("USA")).toBe(false);
    });

    it("returns false for a single letter", () => {
      expect(validateCountryCode("U")).toBe(false);
    });

    it("returns false for digits", () => {
      expect(validateCountryCode("12")).toBe(false);
    });

    it("returns false for a mix of letters and digits", () => {
      expect(validateCountryCode("U1")).toBe(false);
    });

    it("returns false for a code with an inner space", () => {
      expect(validateCountryCode("U S")).toBe(false);
    });

    it("returns false for non-ASCII letters", () => {
      expect(validateCountryCode("Ü1")).toBe(false);
    });
  });

  describe("filterAllowedCountries", () => {
    it("throws when countries is undefined", () => {
      expect(() =>
        filterAllowedCountries(undefined as unknown as string[])
      ).toThrow("Countries array required");
    });

    it("throws when countries is null", () => {
      expect(() =>
        filterAllowedCountries(null as unknown as string[])
      ).toThrow("Countries array required");
    });

    it("returns an empty array for an empty input", () => {
      expect(filterAllowedCountries([])).toEqual([]);
    });

    it("uppercases and trims each entry", () => {
      expect(filterAllowedCountries(["  us ", "de", " Fr"])).toEqual(["US", "DE", "FR"]);
    });

    it("drops entries that are not exactly two characters after trimming", () => {
      expect(filterAllowedCountries(["USA", "U", "", "   ", "GB"])).toEqual(["GB"]);
    });

    it("drops entries longer than two characters even when they start with a valid code", () => {
      expect(filterAllowedCountries(["USAA"])).toEqual([]);
    });

    it("keeps two-character entries without checking that they are letters", () => {
      expect(filterAllowedCountries(["12"])).toEqual(["12"]);
    });

    it("preserves order and duplicates", () => {
      expect(filterAllowedCountries(["ca", "US", "ca"])).toEqual(["CA", "US", "CA"]);
    });
  });
});
