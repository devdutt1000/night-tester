import { describe, it, expect } from "vitest";
import {
  evaluateCompositeRiskScore,
  evaluateEnforcementActionMapping,
  evaluateDecisionAuditTrailLink
} from "../src/fraud-composite-evaluation.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-composite-evaluation", () => {
  const mockContext: TransactionContext = {
    transactionId: "txn-123",
    userId: "user-456",
    amount: 150,
    currency: "USD",
    ipAddress: "127.0.0.1",
    deviceFingerprint: "fp-123",
    billingCountry: "US",
    shippingCountry: "US",
    cardBin: "123456",
    timestamp: "2026-01-01T00:00:00Z",
    merchantId: "merch-789"
  };

  describe("evaluateCompositeRiskScore", () => {
    it("throws an error when context is missing or invalid", () => {
      // @ts-ignore
      expect(() => evaluateCompositeRiskScore(null, [10, 20])).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCompositeRiskScore(undefined, [10, 20])).toThrowError("Invalid parameters provided");
    });

    it("throws an error when subScores is missing or not an array", () => {
      // @ts-ignore
      expect(() => evaluateCompositeRiskScore(mockContext, null)).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCompositeRiskScore(mockContext, undefined)).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCompositeRiskScore(mockContext, "not-an-array")).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCompositeRiskScore(mockContext, 123)).toThrowError("Invalid parameters provided");
    });

    it("handles an empty subScores array correctly", () => {
      const result = evaluateCompositeRiskScore(mockContext, []);
      expect(result).toEqual({
        ruleId: "RULE-COMP-SCORE",
        ruleName: "Composite Risk Score Synthesis Rule",
        triggered: false,
        score: 0,
        reason: "Composite risk score within normal range"
      });
    });

    it("evaluates subScores when average is below or equal to 40 (not triggered)", () => {
      const result = evaluateCompositeRiskScore(mockContext, [10, 20, 30]); // avg 20
      expect(result).toEqual({
        ruleId: "RULE-COMP-SCORE",
        ruleName: "Composite Risk Score Synthesis Rule",
        triggered: false,
        score: 20,
        reason: "Composite risk score within normal range"
      });

      const resultAt40 = evaluateCompositeRiskScore(mockContext, [40, 40]); // avg 40
      expect(resultAt40.triggered).toBe(false);
      expect(resultAt40.score).toBe(40);
    });

    it("evaluates subScores when average is strictly greater than 40 (triggered)", () => {
      const result = evaluateCompositeRiskScore(mockContext, [50, 60, 70]); // avg 60
      expect(result).toEqual({
        ruleId: "RULE-COMP-SCORE",
        ruleName: "Composite Risk Score Synthesis Rule",
        triggered: true,
        score: 60,
        reason: "Composite average risk score elevated: 60.0"
      });
    });

    it("rounds the score correctly and formats floating point averages", () => {
      const result = evaluateCompositeRiskScore(mockContext, [41, 42]); // avg 41.5
      expect(result.score).toBe(42); // Math.round(41.5) is 42
      expect(result.triggered).toBe(true);
      expect(result.reason).toBe("Composite average risk score elevated: 41.5");
    });
  });

  describe("evaluateEnforcementActionMapping", () => {
    it("throws an error when context is missing or finalScore is negative", () => {
      // @ts-ignore
      expect(() => evaluateEnforcementActionMapping(null, 50)).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateEnforcementActionMapping(undefined, 50)).toThrowError("Invalid parameters provided");
      expect(() => evaluateEnforcementActionMapping(mockContext, -1)).toThrowError("Invalid parameters provided");
    });

    it("evaluates scores below 50 (not triggered, automatic approval)", () => {
      const result = evaluateEnforcementActionMapping(mockContext, 30);
      expect(result).toEqual({
        ruleId: "RULE-COMP-ACTION",
        ruleName: "Enforcement Action Mapping Rule",
        triggered: false,
        score: 30,
        reason: "Score (30) permits automatic transaction approval"
      });

      const resultZero = evaluateEnforcementActionMapping(mockContext, 0);
      expect(resultZero.triggered).toBe(false);
      expect(resultZero.score).toBe(0);
      expect(resultZero.reason).toBe("Score (0) permits automatic transaction approval");
    });

    it("evaluates scores between 50 and 79 (triggered, manual review routing)", () => {
      const result = evaluateEnforcementActionMapping(mockContext, 50);
      expect(result).toEqual({
        ruleId: "RULE-COMP-ACTION",
        ruleName: "Enforcement Action Mapping Rule",
        triggered: true,
        score: 50,
        reason: "High risk score (50) triggers manual review routing"
      });

      const resultMid = evaluateEnforcementActionMapping(mockContext, 79);
      expect(resultMid.triggered).toBe(true);
      expect(resultMid.score).toBe(79);
      expect(resultMid.reason).toBe("High risk score (79) triggers manual review routing");
    });

    it("evaluates scores 80 and above (triggered, automated block action)", () => {
      const result = evaluateEnforcementActionMapping(mockContext, 80);
      expect(result).toEqual({
        ruleId: "RULE-COMP-ACTION",
        ruleName: "Enforcement Action Mapping Rule",
        triggered: true,
        score: 80,
        reason: "Critical risk score (80) triggers automated block action"
      });

      const resultHigh = evaluateEnforcementActionMapping(mockContext, 100);
      expect(resultHigh.triggered).toBe(true);
      expect(resultHigh.score).toBe(100);
      expect(resultHigh.reason).toBe("Critical risk score (100) triggers automated block action");
    });
  });

  describe("evaluateDecisionAuditTrailLink", () => {
    it("throws an error when context is missing or auditId is missing/empty", () => {
      // @ts-ignore
      expect(() => evaluateDecisionAuditTrailLink(null, "audit-12345")).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateDecisionAuditTrailLink(undefined, "audit-12345")).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateDecisionAuditTrailLink(mockContext, null)).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateDecisionAuditTrailLink(mockContext, undefined)).toThrowError("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateDecisionAuditTrailLink(mockContext, "")).toThrowError("Invalid parameters provided");
    });

    it("evaluates valid audit IDs with length >= 10 (not triggered)", () => {
      const auditId = "audit-12345"; // length 11
      const result = evaluateDecisionAuditTrailLink(mockContext, auditId);
      expect(result).toEqual({
        ruleId: "RULE-COMP-AUDIT",
        ruleName: "Decision Audit Trail Linking Rule",
        triggered: false,
        score: 0,
        reason: `Decision correctly linked to audit ID ${auditId}`
      });

      const exactLengthId = "1234567890"; // length 10
      const resultExact = evaluateDecisionAuditTrailLink(mockContext, exactLengthId);
      expect(resultExact.triggered).toBe(false);
      expect(resultExact.score).toBe(0);
    });

    it("evaluates invalid audit IDs with length < 10 (triggered with score 25)", () => {
      const auditId = "short"; // length 5
      const result = evaluateDecisionAuditTrailLink(mockContext, auditId);
      expect(result).toEqual({
        ruleId: "RULE-COMP-AUDIT",
        ruleName: "Decision Audit Trail Linking Rule",
        triggered: true,
        score: 25,
        reason: "Invalid or missing audit trail identifier"
      });
    });
  });
});
