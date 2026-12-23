import { describe, it, expect } from "vitest";
import {
  evaluateCardBinLength,
  evaluatePrepaidCardBin,
  evaluateBinCountryMatch,
} from "../src/fraud-card-bin.js";
import { TransactionContext } from "../src/fraud-types.js";

const baseContext: TransactionContext = {
  transactionId: "tx-1",
  userId: "user-1",
  amount: 100,
  currency: "USD",
  ipAddress: "127.0.0.1",
  deviceFingerprint: "device-1",
  billingCountry: "US",
  shippingCountry: "US",
  cardBin: "123456",
  timestamp: new Date().toISOString(),
  merchantId: "merch-1",
};

describe("fraud-card-bin", () => {
  describe("evaluateCardBinLength", () => {
    it("throws error when context is missing or null", () => {
      expect(() => evaluateCardBinLength(null as any)).toThrow(
        "Invalid context or cardBin provided to evaluateCardBinLength"
      );
      expect(() => evaluateCardBinLength(undefined as any)).toThrow(
        "Invalid context or cardBin provided to evaluateCardBinLength"
      );
    });

    it("throws error when cardBin is missing or undefined/null/empty", () => {
      const ctx = { ...baseContext, cardBin: undefined } as any;
      expect(() => evaluateCardBinLength(ctx)).toThrow(
        "Invalid context or cardBin provided to evaluateCardBinLength"
      );
      const ctxNullBin = { ...baseContext, cardBin: null } as any;
      expect(() => evaluateCardBinLength(ctxNullBin)).toThrow(
        "Invalid context or cardBin provided to evaluateCardBinLength"
      );
    });

    it("validates 6-digit BIN successfully", () => {
      const ctx: TransactionContext = { ...baseContext, cardBin: "123456" };
      const result = evaluateCardBinLength(ctx);
      expect(result).toEqual({
        ruleId: "RULE-BIN-LENGTH",
        ruleName: "Card BIN Length Validation",
        triggered: false,
        score: 0,
        reason: "BIN length is valid (6 or 8 digits)",
      });
    });

    it("validates 8-digit BIN successfully", () => {
      const ctx: TransactionContext = { ...baseContext, cardBin: "12345678" };
      const result = evaluateCardBinLength(ctx);
      expect(result).toEqual({
        ruleId: "RULE-BIN-LENGTH",
        ruleName: "Card BIN Length Validation",
        triggered: false,
        score: 0,
        reason: "BIN length is valid (6 or 8 digits)",
      });
    });

    it("trims cardBin and validates successfully", () => {
      const ctx: TransactionContext = { ...baseContext, cardBin: "  123456  " };
      const result = evaluateCardBinLength(ctx);
      expect(result.triggered).toBe(false);
      expect(result.score).toBe(0);
    });

    it("triggers when BIN length is invalid (e.g., 5 digits)", () => {
      const ctx: TransactionContext = { ...baseContext, cardBin: "12345" };
      const result = evaluateCardBinLength(ctx);
      expect(result).toEqual({
        ruleId: "RULE-BIN-LENGTH",
        ruleName: "Card BIN Length Validation",
        triggered: true,
        score: 20,
        reason: "Invalid BIN length",
      });
    });
  });

  describe("evaluatePrepaidCardBin", () => {
    it("throws error when context is missing", () => {
      expect(() => evaluatePrepaidCardBin(null as any, true)).toThrow(
        "Invalid context provided to evaluatePrepaidCardBin"
      );
      expect(() => evaluatePrepaidCardBin(undefined as any, false)).toThrow(
        "Invalid context provided to evaluatePrepaidCardBin"
      );
    });

    it("evaluates prepaid card as true", () => {
      const result = evaluatePrepaidCardBin(baseContext, true);
      expect(result).toEqual({
        ruleId: "RULE-BIN-PREPAID",
        ruleName: "Prepaid Card BIN Rule",
        triggered: true,
        score: 25,
        reason: "Card BIN identified as prepaid/gift card product",
      });
    });

    it("evaluates non-prepaid card as false", () => {
      const result = evaluatePrepaidCardBin(baseContext, false);
      expect(result).toEqual({
        ruleId: "RULE-BIN-PREPAID",
        ruleName: "Prepaid Card BIN Rule",
        triggered: false,
        score: 0,
        reason: "Card is not prepaid",
      });
    });
  });

  describe("evaluateBinCountryMatch", () => {
    it("throws error when context or binCountry is missing", () => {
      expect(() => evaluateBinCountryMatch(null as any, "US")).toThrow(
        "Invalid context or binCountry provided to evaluateBinCountryMatch"
      );
      expect(() => evaluateBinCountryMatch(baseContext, "")).toThrow(
        "Invalid context or binCountry provided to evaluateBinCountryMatch"
      );
      expect(() => evaluateBinCountryMatch(baseContext, null as any)).toThrow(
        "Invalid context or binCountry provided to evaluateBinCountryMatch"
      );
    });

    it("detects matching countries case-insensitively", () => {
      const ctx: TransactionContext = { ...baseContext, billingCountry: "us" };
      const result = evaluateBinCountryMatch(ctx, "US");
      expect(result).toEqual({
        ruleId: "RULE-BIN-COUNTRY",
        ruleName: "BIN Country vs Billing Country Match",
        triggered: false,
        score: 0,
        reason: "BIN country matches billing country",
      });
    });

    it("detects mismatching countries and returns score/reason", () => {
      const ctx: TransactionContext = { ...baseContext, billingCountry: "US" };
      const result = evaluateBinCountryMatch(ctx, "CA");
      expect(result).toEqual({
        ruleId: "RULE-BIN-COUNTRY",
        ruleName: "BIN Country vs Billing Country Match",
        triggered: true,
        score: 35,
        reason: "BIN country (CA) does not match billing country (US)",
      });
    });
  });
});
