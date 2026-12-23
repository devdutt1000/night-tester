import { describe, it, expect } from "vitest";
import { evaluateSubscriptionTrialAbuse, evaluateImmediateUpgradeRisk, evaluateRecurringBillingFailureRate } from "../src/fraud-subscription-fraud.js";
import { TransactionContext } from "../src/fraud-types.js";

const mockContext: TransactionContext = {
  transactionId: "tx-123",
  userId: "user-1",
  amount: 100,
  currency: "USD",
  ipAddress: "127.0.0.1",
  deviceFingerprint: "dev-abc",
  billingCountry: "US",
  shippingCountry: "US",
  cardBin: "123456",
  timestamp: "2023-01-01T00:00:00Z",
  merchantId: "m-1"
};

describe("evaluateSubscriptionTrialAbuse", () => {
  it("should throw error for invalid parameters", () => {
    expect(() => evaluateSubscriptionTrialAbuse(null as any, 1)).toThrow("Invalid parameters provided");
    expect(() => evaluateSubscriptionTrialAbuse(mockContext, -1)).toThrow("Invalid parameters provided");
  });

  it("should return false for low trial count", () => {
    const result = evaluateSubscriptionTrialAbuse(mockContext, 2);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it("should return true for high trial count", () => {
    const result = evaluateSubscriptionTrialAbuse(mockContext, 3);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(40);
    expect(result.reason).toContain("3");
  });
});

describe("evaluateImmediateUpgradeRisk", () => {
  it("should throw error for invalid parameters", () => {
    expect(() => evaluateImmediateUpgradeRisk(null as any, 1)).toThrow("Invalid parameters provided");
    expect(() => evaluateImmediateUpgradeRisk(mockContext, -1)).toThrow("Invalid parameters provided");
  });

  it("should return false for long time since signup", () => {
    const result = evaluateImmediateUpgradeRisk(mockContext, 5);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it("should return true for short time since signup", () => {
    const result = evaluateImmediateUpgradeRisk(mockContext, 4);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(30);
    expect(result.reason).toContain("4");
  });
});

describe("evaluateRecurringBillingFailureRate", () => {
  it("should throw error for invalid parameters", () => {
    expect(() => evaluateRecurringBillingFailureRate(null as any, 1)).toThrow("Invalid parameters provided");
    expect(() => evaluateRecurringBillingFailureRate(mockContext, -1)).toThrow("Invalid parameters provided");
  });

  it("should return false for low failure rate", () => {
    const result = evaluateRecurringBillingFailureRate(mockContext, 2);
    expect(result.triggered).toBe(false);
    expect(result.score).toBe(0);
  });

  it("should return true for high failure rate", () => {
    const result = evaluateRecurringBillingFailureRate(mockContext, 3);
    expect(result.triggered).toBe(true);
    expect(result.score).toBe(45);
    expect(result.reason).toContain("3");
  });
});
