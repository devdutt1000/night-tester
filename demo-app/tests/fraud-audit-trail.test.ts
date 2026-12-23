import { describe, it, expect } from "vitest";
import {
  evaluateWebhookSignatureValidity,
  evaluateAuditLogIntegrity,
  evaluateComplianceRetentionCheck,
} from "../src/fraud-audit-trail.js";
import { TransactionContext } from "../src/fraud-types.js";

const mockContext: TransactionContext = {
  transactionId: "tx-123",
  userId: "user-1",
  amount: 100,
  currency: "USD",
  ipAddress: "127.0.0.1",
  deviceFingerprint: "dev-1",
  billingCountry: "US",
  shippingCountry: "US",
  cardBin: "123456",
  timestamp: "2023-01-01T00:00:00.000Z",
  merchantId: "merch-1",
};

describe("fraud-audit-trail", () => {
  describe("evaluateWebhookSignatureValidity", () => {
    it("should return valid result when signature is valid", () => {
      const result = evaluateWebhookSignatureValidity(mockContext, true);
      expect(result).toEqual({
        ruleId: "RULE-AUDIT-SIG",
        ruleName: "Webhook Cryptographic Signature Rule",
        triggered: false,
        score: 0,
        reason: "Webhook cryptographic signature verified",
      });
    });

    it("should return triggered result when signature is invalid", () => {
      const result = evaluateWebhookSignatureValidity(mockContext, false);
      expect(result).toEqual({
        ruleId: "RULE-AUDIT-SIG",
        ruleName: "Webhook Cryptographic Signature Rule",
        triggered: true,
        score: 75,
        reason: "Invalid or missing webhook HMAC signature",
      });
    });

    it("should throw error when context is missing", () => {
      expect(() => evaluateWebhookSignatureValidity(null as unknown as TransactionContext, true)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("should throw error when isSignatureValid is not a boolean", () => {
      expect(() => evaluateWebhookSignatureValidity(mockContext, "true" as unknown as boolean)).toThrow(
        "Invalid parameters provided"
      );
    });
  });

  describe("evaluateAuditLogIntegrity", () => {
    it("should return valid result when audit hash is valid", () => {
      const result = evaluateAuditLogIntegrity(mockContext, true);
      expect(result).toEqual({
        ruleId: "RULE-AUDIT-INTEGRITY",
        ruleName: "Audit Log Integrity Rule",
        triggered: false,
        score: 0,
        reason: "Audit trail integrity verified",
      });
    });

    it("should return triggered result when audit hash is invalid", () => {
      const result = evaluateAuditLogIntegrity(mockContext, false);
      expect(result).toEqual({
        ruleId: "RULE-AUDIT-INTEGRITY",
        ruleName: "Audit Log Integrity Rule",
        triggered: true,
        score: 90,
        reason: "Audit log chain hash verification failed",
      });
    });

    it("should throw error when context is missing", () => {
      expect(() => evaluateAuditLogIntegrity(null as unknown as TransactionContext, true)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("should throw error when isAuditHashValid is not a boolean", () => {
      expect(() => evaluateAuditLogIntegrity(mockContext, 1 as unknown as boolean)).toThrow(
        "Invalid parameters provided"
      );
    });
  });

  describe("evaluateComplianceRetentionCheck", () => {
    it("should not trigger when record age is within compliance window", () => {
      const result = evaluateComplianceRetentionCheck(mockContext, 100);
      expect(result).toEqual({
        ruleId: "RULE-AUDIT-RETENTION",
        ruleName: "Compliance Retention Period Rule",
        triggered: false,
        score: 0,
        reason: "Retention period within compliance window",
      });
    });

    it("should trigger when record age exceeds 7 years (2555 days)", () => {
      const result = evaluateComplianceRetentionCheck(mockContext, 2556);
      expect(result).toEqual({
        ruleId: "RULE-AUDIT-RETENTION",
        ruleName: "Compliance Retention Period Rule",
        triggered: true,
        score: 10,
        reason: "Record age (2556 days) exceeds standard 7-year retention limit",
      });
    });

    it("should not trigger when record age is exactly 2555 days", () => {
      const result = evaluateComplianceRetentionCheck(mockContext, 2555);
      expect(result.triggered).toBe(false);
    });

    it("should throw error when context is missing", () => {
      expect(() => evaluateComplianceRetentionCheck(null as unknown as TransactionContext, 100)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("should throw error when recordAgeDays is negative", () => {
      expect(() => evaluateComplianceRetentionCheck(mockContext, -1)).toThrow(
        "Invalid parameters provided"
      );
    });
  });
});
