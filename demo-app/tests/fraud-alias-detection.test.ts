import { describe, it, expect } from "vitest";
import {
  evaluateHighRiskAliasPattern,
  evaluateDisposablePhoneNumber,
  evaluateNameEmailMismatch
} from "../src/fraud-alias-detection.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-alias-detection", () => {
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

  describe("evaluateHighRiskAliasPattern", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateHighRiskAliasPattern(null, "John Doe")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateHighRiskAliasPattern(undefined, "John Doe")).toThrow("Invalid parameters provided");
    });

    it("throws an error when fullName is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateHighRiskAliasPattern(baseContext, null)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateHighRiskAliasPattern(baseContext, undefined)).toThrow("Invalid parameters provided");
    });

    it("throws an error when fullName is empty or whitespace", () => {
      expect(() => evaluateHighRiskAliasPattern(baseContext, "")).toThrow("Invalid parameters provided");
      expect(() => evaluateHighRiskAliasPattern(baseContext, "   ")).toThrow("Invalid parameters provided");
    });

    it("triggers when name is in the suspicious names list (case insensitive or with whitespace)", () => {
      const suspicious = ['test user', 'fraud test', 'john doe', 'asdfghjkl', 'qwerty'];
      for (const name of suspicious) {
        const result = evaluateHighRiskAliasPattern(baseContext, `  ${name.toUpperCase()}  `);
        expect(result).toEqual({
          ruleId: 'RULE-ALIAS-NAME',
          ruleName: 'High Risk Name Pattern Rule',
          triggered: true,
          score: 35,
          reason: `Customer name "  ${name.toUpperCase()}  " matches test or suspicious pattern`
        });
      }
    });

    it("triggers when name length is less than 3 characters after trim", () => {
      const result = evaluateHighRiskAliasPattern(baseContext, " Al ");
      expect(result).toEqual({
        ruleId: 'RULE-ALIAS-NAME',
        ruleName: 'High Risk Name Pattern Rule',
        triggered: true,
        score: 35,
        reason: 'Customer name " Al " matches test or suspicious pattern'
      });
    });

    it("does not trigger when name is valid and length >= 3 and not suspicious", () => {
      const result = evaluateHighRiskAliasPattern(baseContext, "Alice Smith");
      expect(result).toEqual({
        ruleId: 'RULE-ALIAS-NAME',
        ruleName: 'High Risk Name Pattern Rule',
        triggered: false,
        score: 0,
        reason: 'Customer name format is valid'
      });
    });
  });

  describe("evaluateDisposablePhoneNumber", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateDisposablePhoneNumber(null, "VOIP")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateDisposablePhoneNumber(undefined, "VOIP")).toThrow("Invalid parameters provided");
    });

    it("throws an error when phoneType is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateDisposablePhoneNumber(baseContext, null)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateDisposablePhoneNumber(baseContext, undefined)).toThrow("Invalid parameters provided");
    });

    it("throws an error when phoneType is empty or whitespace", () => {
      expect(() => evaluateDisposablePhoneNumber(baseContext, "")).toThrow("Invalid parameters provided");
      expect(() => evaluateDisposablePhoneNumber(baseContext, "   ")).toThrow("Invalid parameters provided");
    });

    it("triggers when phoneType is VOIP, BURNER, or VIRTUAL (case insensitive)", () => {
      const types = ['voip', 'BURNER', 'virtual'];
      for (const type of types) {
        const result = evaluateDisposablePhoneNumber(baseContext, type);
        expect(result).toEqual({
          ruleId: 'RULE-ALIAS-PHONE',
          ruleName: 'VoIP / Burner Phone Detection Rule',
          triggered: true,
          score: 30,
          reason: `Phone number classified as ${type.toUpperCase()}`
        });
      }
    });

    it("does not trigger when phoneType is standard (MOBILE, LANDLINE, etc.)", () => {
      const result = evaluateDisposablePhoneNumber(baseContext, "MOBILE");
      expect(result).toEqual({
        ruleId: 'RULE-ALIAS-PHONE',
        ruleName: 'VoIP / Burner Phone Detection Rule',
        triggered: false,
        score: 0,
        reason: 'Phone number is standard mobile/landline'
      });
    });
  });

  describe("evaluateNameEmailMismatch", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateNameEmailMismatch(null, "Alice Smith", "alice@example.com")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateNameEmailMismatch(undefined, "Alice Smith", "alice@example.com")).toThrow("Invalid parameters provided");
    });

    it("throws an error when customerName is missing, empty, or whitespace", () => {
      // @ts-ignore
      expect(() => evaluateNameEmailMismatch(baseContext, null, "alice@example.com")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateNameEmailMismatch(baseContext, undefined, "alice@example.com")).toThrow("Invalid parameters provided");
      expect(() => evaluateNameEmailMismatch(baseContext, "", "alice@example.com")).toThrow("Invalid parameters provided");
    });

    it("throws an error when email is missing, empty, or invalid (no @)", () => {
      // @ts-ignore
      expect(() => evaluateNameEmailMismatch(baseContext, "Alice Smith", null)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateNameEmailMismatch(baseContext, "Alice Smith", undefined)).toThrow("Invalid parameters provided");
      expect(() => evaluateNameEmailMismatch(baseContext, "Alice Smith", "")).toThrow("Invalid parameters provided");
      expect(() => evaluateNameEmailMismatch(baseContext, "Alice Smith", "invalidemail")).toThrow("Invalid parameters provided");
    });

    it("does not trigger when a name part longer than 2 chars is included in email username", () => {
      const result = evaluateNameEmailMismatch(baseContext, "Alice Smith", "alice.smith@example.com");
      expect(result).toEqual({
        ruleId: 'RULE-ALIAS-MATCH',
        ruleName: 'Name vs Email Correspondence Rule',
        triggered: false,
        score: 0,
        reason: 'Email name aligns with customer name'
      });
    });

    it("triggers when no name part longer than 2 chars matches email username", () => {
      const result = evaluateNameEmailMismatch(baseContext, "Alice Smith", "bob123@example.com");
      expect(result).toEqual({
        ruleId: 'RULE-ALIAS-MATCH',
        ruleName: 'Name vs Email Correspondence Rule',
        triggered: true,
        score: 25,
        reason: 'No correspondence between customer name (Alice Smith) and email handle (bob123)'
      });
    });

    it("ignores name parts <= 2 characters when checking correspondence", () => {
      // 'Al' is 2 chars, so it won't match even if in email, but here let's test short name parts
      const result = evaluateNameEmailMismatch(baseContext, "J R Smith", "jrsmith@example.com");
      // 'j' (1), 'r' (1), 'smith' (5 -> in email 'jrsmith')
      expect(result.triggered).toBe(false);
    });
  });
});
