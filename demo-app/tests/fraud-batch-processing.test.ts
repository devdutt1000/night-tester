import { describe, it, expect } from "vitest";
import {
  evaluateBatchSizeLimit,
  evaluateBatchItemFailureRate,
  evaluateConcurrentBatchLimit
} from "../src/fraud-batch-processing.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-batch-processing", () => {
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

  describe("evaluateBatchSizeLimit", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateBatchSizeLimit(null, 100)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateBatchSizeLimit(undefined, 100)).toThrow("Invalid parameters provided");
    });

    it("throws an error when batchSize <= 0", () => {
      expect(() => evaluateBatchSizeLimit(baseContext, 0)).toThrow("Invalid parameters provided");
      expect(() => evaluateBatchSizeLimit(baseContext, -10)).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when batchSize is within normal limits (<= 1000)", () => {
      const result = evaluateBatchSizeLimit(baseContext, 500);
      expect(result).toEqual({
        ruleId: "RULE-BATCH-SIZE",
        ruleName: "Batch Size Limitation Rule",
        triggered: false,
        score: 0,
        reason: "Batch size within normal limits"
      });

      const boundaryResult = evaluateBatchSizeLimit(baseContext, 1000);
      expect(boundaryResult).toEqual({
        ruleId: "RULE-BATCH-SIZE",
        ruleName: "Batch Size Limitation Rule",
        triggered: false,
        score: 0,
        reason: "Batch size within normal limits"
      });
    });

    it("returns triggered result with score 15 when batchSize > 1000", () => {
      const result = evaluateBatchSizeLimit(baseContext, 1500);
      expect(result).toEqual({
        ruleId: "RULE-BATCH-SIZE",
        ruleName: "Batch Size Limitation Rule",
        triggered: true,
        score: 15,
        reason: "Large evaluation batch size: 1500 transactions"
      });
    });
  });

  describe("evaluateBatchItemFailureRate", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateBatchItemFailureRate(null, 0.02)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateBatchItemFailureRate(undefined, 0.02)).toThrow("Invalid parameters provided");
    });

    it("throws an error when failedItemRatio is out of valid range [0, 1]", () => {
      expect(() => evaluateBatchItemFailureRate(baseContext, -0.01)).toThrow("Invalid parameters provided");
      expect(() => evaluateBatchItemFailureRate(baseContext, 1.01)).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when failedItemRatio <= 0.05", () => {
      const result = evaluateBatchItemFailureRate(baseContext, 0.03);
      expect(result).toEqual({
        ruleId: "RULE-BATCH-FAIL",
        ruleName: "Batch Item Failure Rate Rule",
        triggered: false,
        score: 0,
        reason: "Batch item failure rate nominal"
      });

      const boundaryResult = evaluateBatchItemFailureRate(baseContext, 0.05);
      expect(boundaryResult).toEqual({
        ruleId: "RULE-BATCH-FAIL",
        ruleName: "Batch Item Failure Rate Rule",
        triggered: false,
        score: 0,
        reason: "Batch item failure rate nominal"
      });
    });

    it("returns triggered result with score 40 when failedItemRatio > 0.05", () => {
      const result = evaluateBatchItemFailureRate(baseContext, 0.085);
      expect(result).toEqual({
        ruleId: "RULE-BATCH-FAIL",
        ruleName: "Batch Item Failure Rate Rule",
        triggered: true,
        score: 40,
        reason: "High batch item failure rate: 8.5%"
      });
    });
  });

  describe("evaluateConcurrentBatchLimit", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateConcurrentBatchLimit(null, 5)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateConcurrentBatchLimit(undefined, 5)).toThrow("Invalid parameters provided");
    });

    it("throws an error when activeBatchCount < 0", () => {
      expect(() => evaluateConcurrentBatchLimit(baseContext, -1)).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when activeBatchCount <= 10", () => {
      const result = evaluateConcurrentBatchLimit(baseContext, 5);
      expect(result).toEqual({
        ruleId: "RULE-BATCH-CONCURRENCY",
        ruleName: "Concurrent Batch Limit Rule",
        triggered: false,
        score: 0,
        reason: "Concurrent batch count within resource limits"
      });

      const boundaryResult = evaluateConcurrentBatchLimit(baseContext, 10);
      expect(boundaryResult).toEqual({
        ruleId: "RULE-BATCH-CONCURRENCY",
        ruleName: "Concurrent Batch Limit Rule",
        triggered: false,
        score: 0,
        reason: "Concurrent batch count within resource limits"
      });
    });

    it("returns triggered result with score 30 when activeBatchCount > 10", () => {
      const result = evaluateConcurrentBatchLimit(baseContext, 15);
      expect(result).toEqual({
        ruleId: "RULE-BATCH-CONCURRENCY",
        ruleName: "Concurrent Batch Limit Rule",
        triggered: true,
        score: 30,
        reason: "High concurrent batch evaluation load: 15 active batches"
      });
    });
  });
});
