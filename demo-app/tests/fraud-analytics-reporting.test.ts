import { describe, it, expect } from "vitest";
import {
  evaluateReportGenerationInterval,
  evaluateExportFormatValidity,
  evaluateAnalyticsPayloadSize
} from "../src/fraud-analytics-reporting.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-analytics-reporting", () => {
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

  describe("evaluateReportGenerationInterval", () => {
    it("throws an error when context is missing or daysSinceLastReport is negative", () => {
      // @ts-ignore
      expect(() => evaluateReportGenerationInterval(null, 10)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateReportGenerationInterval(undefined, 10)).toThrow("Invalid parameters provided");
      expect(() => evaluateReportGenerationInterval(baseContext, -1)).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when daysSinceLastReport is 30 or less", () => {
      const result30 = evaluateReportGenerationInterval(baseContext, 30);
      expect(result30).toEqual({
        ruleId: "RULE-REP-INTERVAL",
        ruleName: "Fraud Analytics Schedule Rule",
        triggered: false,
        score: 0,
        reason: "Fraud analytics report schedule up to date"
      });

      const result0 = evaluateReportGenerationInterval(baseContext, 0);
      expect(result0).toEqual({
        ruleId: "RULE-REP-INTERVAL",
        ruleName: "Fraud Analytics Schedule Rule",
        triggered: false,
        score: 0,
        reason: "Fraud analytics report schedule up to date"
      });
    });

    it("returns triggered result with score 5 when daysSinceLastReport exceeds 30", () => {
      const result = evaluateReportGenerationInterval(baseContext, 31);
      expect(result).toEqual({
        ruleId: "RULE-REP-INTERVAL",
        ruleName: "Fraud Analytics Schedule Rule",
        triggered: true,
        score: 5,
        reason: "Analytics report interval overdue: 31 days since last run"
      });
    });
  });

  describe("evaluateExportFormatValidity", () => {
    it("throws an error when context or exportFormat is missing/empty", () => {
      // @ts-ignore
      expect(() => evaluateExportFormatValidity(null, "CSV")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateExportFormatValidity(undefined, "CSV")).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateExportFormatValidity(baseContext, null)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateExportFormatValidity(baseContext, undefined)).toThrow("Invalid parameters provided");
      expect(() => evaluateExportFormatValidity(baseContext, "")).toThrow("Invalid parameters provided");
    });

    it("returns supported result when export format is valid (case-insensitive)", () => {
      const formats = ["CSV", "json", "PDF", "PaRqUeT"];
      for (const fmt of formats) {
        const result = evaluateExportFormatValidity(baseContext, fmt);
        expect(result.triggered).toBe(false);
        expect(result.score).toBe(0);
        expect(result.ruleId).toBe("RULE-REP-FORMAT");
        expect(result.ruleName).toBe("Analytics Export Format Validation Rule");
        expect(result.reason).toContain("Export format");
      }
    });

    it("returns triggered result with score 20 when export format is unsupported", () => {
      const result = evaluateExportFormatValidity(baseContext, "XML");
      expect(result).toEqual({
        ruleId: "RULE-REP-FORMAT",
        ruleName: "Analytics Export Format Validation Rule",
        triggered: true,
        score: 20,
        reason: "Unsupported export format: XML"
      });
    });
  });

  describe("evaluateAnalyticsPayloadSize", () => {
    it("throws an error when context is missing or recordCount is negative", () => {
      // @ts-ignore
      expect(() => evaluateAnalyticsPayloadSize(null, 100)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateAnalyticsPayloadSize(undefined, 100)).toThrow("Invalid parameters provided");
      expect(() => evaluateAnalyticsPayloadSize(baseContext, -1)).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when recordCount is 100,000 or less", () => {
      const result100k = evaluateAnalyticsPayloadSize(baseContext, 100000);
      expect(result100k).toEqual({
        ruleId: "RULE-REP-SIZE",
        ruleName: "Analytics Payload Size Rule",
        triggered: false,
        score: 0,
        reason: "Analytics payload size within limits"
      });

      const result0 = evaluateAnalyticsPayloadSize(baseContext, 0);
      expect(result0).toEqual({
        ruleId: "RULE-REP-SIZE",
        ruleName: "Analytics Payload Size Rule",
        triggered: false,
        score: 0,
        reason: "Analytics payload size within limits"
      });
    });

    it("returns triggered result with score 10 when recordCount exceeds 100,000", () => {
      const result = evaluateAnalyticsPayloadSize(baseContext, 100001);
      expect(result).toEqual({
        ruleId: "RULE-REP-SIZE",
        ruleName: "Analytics Payload Size Rule",
        triggered: true,
        score: 10,
        reason: "Large analytics export payload: 100001 records (chunking recommended)"
      });
    });
  });
});
