import { describe, it, expect } from "vitest";
import {
  evaluateCountryMismatch,
  evaluateHighRiskCountryMismatch,
  evaluateAddressCompleteness
} from "../src/fraud-address-mismatch.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-address-mismatch", () => {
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

  describe("evaluateCountryMismatch", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateCountryMismatch(null)).toThrow(
        "Invalid context or countries provided to evaluateCountryMismatch"
      );
      // @ts-ignore
      expect(() => evaluateCountryMismatch(undefined)).toThrow(
        "Invalid context or countries provided to evaluateCountryMismatch"
      );
    });

    it("throws an error when billingCountry or shippingCountry is missing", () => {
      const invalidCtx1 = { ...baseContext, billingCountry: "" };
      expect(() => evaluateCountryMismatch(invalidCtx1)).toThrow(
        "Invalid context or countries provided to evaluateCountryMismatch"
      );

      const invalidCtx2 = { ...baseContext, shippingCountry: "" };
      expect(() => evaluateCountryMismatch(invalidCtx2)).toThrow(
        "Invalid context or countries provided to evaluateCountryMismatch"
      );

      const invalidCtx3 = { ...baseContext, shippingCountry: undefined as unknown as string };
      expect(() => evaluateCountryMismatch(invalidCtx3)).toThrow(
        "Invalid context or countries provided to evaluateCountryMismatch"
      );

      const invalidCtx4 = { ...baseContext, billingCountry: null as unknown as string };
      expect(() => evaluateCountryMismatch(invalidCtx4)).toThrow(
        "Invalid context or countries provided to evaluateCountryMismatch"
      );
    });

    it("returns untriggered result when billing and shipping countries match (case insensitive)", () => {
      const ctx: TransactionContext = {
        ...baseContext,
        billingCountry: "us",
        shippingCountry: "US"
      };
      const result = evaluateCountryMismatch(ctx);
      expect(result).toEqual({
        ruleId: "RULE-ADDR-COUNTRY",
        ruleName: "Billing/Shipping Country Mismatch Rule",
        triggered: false,
        score: 0,
        reason: "Billing and shipping countries match"
      });
    });

    it("returns triggered result with score 25 when billing and shipping countries mismatch", () => {
      const ctx: TransactionContext = {
        ...baseContext,
        billingCountry: "US",
        shippingCountry: "CA"
      };
      const result = evaluateCountryMismatch(ctx);
      expect(result).toEqual({
        ruleId: "RULE-ADDR-COUNTRY",
        ruleName: "Billing/Shipping Country Mismatch Rule",
        triggered: true,
        score: 25,
        reason: "Country mismatch: billing is US, shipping is CA"
      });
    });
  });

  describe("evaluateHighRiskCountryMismatch", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateHighRiskCountryMismatch(null)).toThrow(
        "Invalid context or shippingCountry provided"
      );
      // @ts-ignore
      expect(() => evaluateHighRiskCountryMismatch(undefined)).toThrow(
        "Invalid context or shippingCountry provided"
      );
    });

    it("throws an error when shippingCountry is missing", () => {
      const invalidCtx = { ...baseContext, shippingCountry: "" };
      expect(() => evaluateHighRiskCountryMismatch(invalidCtx)).toThrow(
        "Invalid context or shippingCountry provided"
      );
    });

    it("returns untriggered result for standard shipping country", () => {
      const ctx: TransactionContext = {
        ...baseContext,
        shippingCountry: "US"
      };
      const result = evaluateHighRiskCountryMismatch(ctx);
      expect(result).toEqual({
        ruleId: "RULE-ADDR-HIGH-RISK",
        ruleName: "High Risk Shipping Destination Rule",
        triggered: false,
        score: 0,
        reason: "Shipping destination is standard"
      });
    });

    it("returns triggered result with score 50 for high risk shipping country (XX, YY, ZZ case insensitive)", () => {
      const highRiskCodes = ["XX", "yy", "ZZ"];
      for (const code of highRiskCodes) {
        const ctx: TransactionContext = {
          ...baseContext,
          shippingCountry: code
        };
        const result = evaluateHighRiskCountryMismatch(ctx);
        expect(result).toEqual({
          ruleId: "RULE-ADDR-HIGH-RISK",
          ruleName: "High Risk Shipping Destination Rule",
          triggered: true,
          score: 50,
          reason: `Shipping destination ${code.toUpperCase()} is high risk`
        });
      }
    });
  });

  describe("evaluateAddressCompleteness", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateAddressCompleteness(null)).toThrow(
        "Invalid context provided to evaluateAddressCompleteness"
      );
      // @ts-ignore
      expect(() => evaluateAddressCompleteness(undefined)).toThrow(
        "Invalid context provided to evaluateAddressCompleteness"
      );
    });

    it("returns untriggered result when all address details are provided", () => {
      const result = evaluateAddressCompleteness(baseContext, "123 Main St", "98101");
      expect(result).toEqual({
        ruleId: "RULE-ADDR-COMPLETE",
        ruleName: "Address Completeness Check",
        triggered: false,
        score: 0,
        reason: "Address details complete"
      });
    });

    it("returns score 15 when exactly one field is missing or empty/whitespace", () => {
      // Missing postalCode
      const res1 = evaluateAddressCompleteness(baseContext, "123 Main St", "");
      expect(res1).toEqual({
        ruleId: "RULE-ADDR-COMPLETE",
        ruleName: "Address Completeness Check",
        triggered: true,
        score: 15,
        reason: "Missing some address details (e.g. postal code or address line)"
      });

      // Missing addressLine1 (whitespace)
      const res2 = evaluateAddressCompleteness(baseContext, "   ", "98101");
      expect(res2.triggered).toBe(true);
      expect(res2.score).toBe(15);
    });

    it("returns score 30 when multiple (both) fields are missing or empty/whitespace", () => {
      // Both missing (undefined / empty)
      const res1 = evaluateAddressCompleteness(baseContext);
      expect(res1).toEqual({
        ruleId: "RULE-ADDR-COMPLETE",
        ruleName: "Address Completeness Check",
        triggered: true,
        score: 30,
        reason: "Critical address details missing"
      });

      // Both empty/whitespace
      const res2 = evaluateAddressCompleteness(baseContext, "", "   ");
      expect(res2.triggered).toBe(true);
      expect(res2.score).toBe(30);
      expect(res2.reason).toBe("Critical address details missing");
    });
  });
});
