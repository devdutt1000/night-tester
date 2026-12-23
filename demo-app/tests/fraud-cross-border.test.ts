import { describe, it, expect } from "vitest";
import {
  evaluateCrossBorderVelocity,
  evaluateCurrencyConversionRisk,
  evaluateSanctionedCountryProximity
} from "../src/fraud-cross-border.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-cross-border", () => {
  const baseContext: TransactionContext = {
    transactionId: "txn-123",
    userId: "user-456",
    amount: 100,
    currency: "USD",
    ipAddress: "192.168.1.1",
    deviceFingerprint: "device-xyz",
    billingCountry: "US",
    shippingCountry: "US",
    cardBin: "123456",
    timestamp: "2026-03-30T00:00:00Z",
    merchantId: "merchant-789"
  };

  describe("evaluateCrossBorderVelocity", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateCrossBorderVelocity(null, 2)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCrossBorderVelocity(undefined, 2)).toThrow("Invalid parameters provided");
    });

    it("throws an error when internationalTxCount is negative", () => {
      expect(() => evaluateCrossBorderVelocity(baseContext, -1)).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when internationalTxCount is <= 3", () => {
      const result0 = evaluateCrossBorderVelocity(baseContext, 0);
      expect(result0).toEqual({
        ruleId: "RULE-XBORDER-VEL",
        ruleName: "Cross-Border Velocity Rule",
        triggered: false,
        score: 0,
        reason: "Cross-border transaction frequency normal"
      });

      const result3 = evaluateCrossBorderVelocity(baseContext, 3);
      expect(result3).toEqual({
        ruleId: "RULE-XBORDER-VEL",
        ruleName: "Cross-Border Velocity Rule",
        triggered: false,
        score: 0,
        reason: "Cross-border transaction frequency normal"
      });
    });

    it("returns triggered result with score 35 when internationalTxCount is > 3", () => {
      const result4 = evaluateCrossBorderVelocity(baseContext, 4);
      expect(result4).toEqual({
        ruleId: "RULE-XBORDER-VEL",
        ruleName: "Cross-Border Velocity Rule",
        triggered: true,
        score: 35,
        reason: "High frequency of cross-border transactions: 4 today"
      });

      const result10 = evaluateCrossBorderVelocity(baseContext, 10);
      expect(result10).toEqual({
        ruleId: "RULE-XBORDER-VEL",
        ruleName: "Cross-Border Velocity Rule",
        triggered: true,
        score: 35,
        reason: "High frequency of cross-border transactions: 10 today"
      });
    });
  });

  describe("evaluateCurrencyConversionRisk", () => {
    it("throws an error when context, baseCurrency, or targetCurrency is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateCurrencyConversionRisk(null, "USD", "EUR")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCurrencyConversionRisk(undefined, "USD", "EUR")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCurrencyConversionRisk(baseContext, null, "EUR")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCurrencyConversionRisk(baseContext, undefined, "EUR")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCurrencyConversionRisk(baseContext, "", "EUR")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCurrencyConversionRisk(baseContext, "USD", null)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCurrencyConversionRisk(baseContext, "USD", undefined)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCurrencyConversionRisk(baseContext, "USD", "")).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when currencies match (case-insensitive)", () => {
      const result = evaluateCurrencyConversionRisk(baseContext, "usd", "USD");
      expect(result).toEqual({
        ruleId: "RULE-XBORDER-FX",
        ruleName: "Currency Conversion Risk Rule",
        triggered: false,
        score: 0,
        reason: "Currencies match"
      });
    });

    it("returns triggered result with score 15 when currencies mismatch", () => {
      const result = evaluateCurrencyConversionRisk(baseContext, "USD", "EUR");
      expect(result).toEqual({
        ruleId: "RULE-XBORDER-FX",
        ruleName: "Currency Conversion Risk Rule",
        triggered: true,
        score: 15,
        reason: "Currency conversion required from USD to EUR"
      });
    });
  });

  describe("evaluateSanctionedCountryProximity", () => {
    it("throws an error when context or countryCode is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateSanctionedCountryProximity(null, "XX")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateSanctionedCountryProximity(undefined, "XX")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateSanctionedCountryProximity(baseContext, null)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateSanctionedCountryProximity(baseContext, undefined)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateSanctionedCountryProximity(baseContext, "")).toThrow("Invalid parameters provided");
    });

    it("returns triggered result with score 90 for embargoed countries (XX, ZZ, case-insensitive)", () => {
      const resultXX = evaluateSanctionedCountryProximity(baseContext, "xx");
      expect(resultXX).toEqual({
        ruleId: "RULE-XBORDER-SANCTION",
        ruleName: "Sanctioned Country Proximity Rule",
        triggered: true,
        score: 90,
        reason: "Country XX is subject to severe economic sanctions"
      });

      const resultZZ = evaluateSanctionedCountryProximity(baseContext, "ZZ");
      expect(resultZZ).toEqual({
        ruleId: "RULE-XBORDER-SANCTION",
        ruleName: "Sanctioned Country Proximity Rule",
        triggered: true,
        score: 90,
        reason: "Country ZZ is subject to severe economic sanctions"
      });
    });

    it("returns untriggered result with score 0 for non-embargoed countries", () => {
      const result = evaluateSanctionedCountryProximity(baseContext, "US");
      expect(result).toEqual({
        ruleId: "RULE-XBORDER-SANCTION",
        ruleName: "Sanctioned Country Proximity Rule",
        triggered: false,
        score: 0,
        reason: "Country is not sanctioned"
      });
    });
  });
});
