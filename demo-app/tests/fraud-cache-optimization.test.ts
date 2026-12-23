import { describe, it, expect } from "vitest";
import {
  evaluateCacheHitEfficiency,
  evaluateStaleCacheInvalidation,
  evaluateMemoryConsumptionLimit
} from "../src/fraud-cache-optimization.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-cache-optimization", () => {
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

  describe("evaluateCacheHitEfficiency", () => {
    it("throws an error when context is missing or invalid", () => {
      // @ts-ignore
      expect(() => evaluateCacheHitEfficiency(null, 0.6)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateCacheHitEfficiency(undefined, 0.6)).toThrow("Invalid parameters provided");
    });

    it("throws an error when cacheHitRatio is out of range (< 0 or > 1)", () => {
      expect(() => evaluateCacheHitEfficiency(baseContext, -0.1)).toThrow("Invalid parameters provided");
      expect(() => evaluateCacheHitEfficiency(baseContext, 1.1)).toThrow("Invalid parameters provided");
    });

    it("does not trigger when cacheHitRatio is >= 0.5", () => {
      const result1 = evaluateCacheHitEfficiency(baseContext, 0.5);
      expect(result1).toEqual({
        ruleId: "RULE-CACHE-HIT",
        ruleName: "Cache Hit Efficiency Rule",
        triggered: false,
        score: 0,
        reason: "Cache hit ratio optimal"
      });

      const result2 = evaluateCacheHitEfficiency(baseContext, 0.9);
      expect(result2.triggered).toBe(false);
      expect(result2.score).toBe(0);
    });

    it("triggers when cacheHitRatio is < 0.5", () => {
      const result = evaluateCacheHitEfficiency(baseContext, 0.4);
      expect(result).toEqual({
        ruleId: "RULE-CACHE-HIT",
        ruleName: "Cache Hit Efficiency Rule",
        triggered: true,
        score: 10,
        reason: "Low rule cache hit ratio: 40%"
      });

      const resultZero = evaluateCacheHitEfficiency(baseContext, 0);
      expect(resultZero.triggered).toBe(true);
      expect(resultZero.score).toBe(10);
      expect(resultZero.reason).toBe("Low rule cache hit ratio: 0%");
    });
  });

  describe("evaluateStaleCacheInvalidation", () => {
    it("throws an error when context is missing or invalid", () => {
      // @ts-ignore
      expect(() => evaluateStaleCacheInvalidation(null, 30)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateStaleCacheInvalidation(undefined, 30)).toThrow("Invalid parameters provided");
    });

    it("throws an error when cacheAgeMinutes is negative", () => {
      expect(() => evaluateStaleCacheInvalidation(baseContext, -1)).toThrow("Invalid parameters provided");
    });

    it("does not trigger when cacheAgeMinutes is <= 60", () => {
      const result1 = evaluateStaleCacheInvalidation(baseContext, 0);
      expect(result1).toEqual({
        ruleId: "RULE-CACHE-STALE",
        ruleName: "Stale Cache Invalidation Rule",
        triggered: false,
        score: 0,
        reason: "Cache entries fresh"
      });

      const result2 = evaluateStaleCacheInvalidation(baseContext, 60);
      expect(result2.triggered).toBe(false);
      expect(result2.score).toBe(0);
    });

    it("triggers when cacheAgeMinutes is > 60", () => {
      const result = evaluateStaleCacheInvalidation(baseContext, 61);
      expect(result).toEqual({
        ruleId: "RULE-CACHE-STALE",
        ruleName: "Stale Cache Invalidation Rule",
        triggered: true,
        score: 20,
        reason: "Cache age exceeds TTL threshold: 61 minutes"
      });
    });
  });

  describe("evaluateMemoryConsumptionLimit", () => {
    it("throws an error when context is missing or invalid", () => {
      // @ts-ignore
      expect(() => evaluateMemoryConsumptionLimit(null, 500)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateMemoryConsumptionLimit(undefined, 500)).toThrow("Invalid parameters provided");
    });

    it("throws an error when memoryUsedMb is negative", () => {
      expect(() => evaluateMemoryConsumptionLimit(baseContext, -5)).toThrow("Invalid parameters provided");
    });

    it("does not trigger when memoryUsedMb is <= 1024", () => {
      const result1 = evaluateMemoryConsumptionLimit(baseContext, 0);
      expect(result1).toEqual({
        ruleId: "RULE-CACHE-MEMORY",
        ruleName: "Cache Memory Consumption Rule",
        triggered: false,
        score: 0,
        reason: "Rule engine memory consumption normal"
      });

      const result2 = evaluateMemoryConsumptionLimit(baseContext, 1024);
      expect(result2.triggered).toBe(false);
      expect(result2.score).toBe(0);
    });

    it("triggers when memoryUsedMb is > 1024", () => {
      const result = evaluateMemoryConsumptionLimit(baseContext, 1025);
      expect(result).toEqual({
        ruleId: "RULE-CACHE-MEMORY",
        ruleName: "Cache Memory Consumption Rule",
        triggered: true,
        score: 35,
        reason: "High memory consumption in cache store: 1025 MB"
      });
    });
  });
});
