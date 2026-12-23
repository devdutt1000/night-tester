import { describe, it, expect } from "vitest";
import {
  evaluatePartitionBalanceRatio,
  evaluateDistributedHeartbeatTimeout,
  evaluateReplicationLagThreshold
} from "../src/fraud-distributed-node.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-distributed-node", () => {
  const baseContext: TransactionContext = {
    transactionId: "txn-dist-1",
    userId: "user-dist-1",
    amount: 150,
    currency: "USD",
    ipAddress: "10.0.0.1",
    deviceFingerprint: "device-dist-1",
    billingCountry: "US",
    shippingCountry: "US",
    cardBin: "123456",
    timestamp: "2026-03-30T00:00:00Z",
    merchantId: "merchant-1"
  };

  describe("evaluatePartitionBalanceRatio", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluatePartitionBalanceRatio(null, 0.5)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluatePartitionBalanceRatio(undefined, 0.5)).toThrow("Invalid parameters provided");
    });

    it("throws an error when largestPartitionShare is out of bounds (< 0 or > 1)", () => {
      expect(() => evaluatePartitionBalanceRatio(baseContext, -0.1)).toThrow("Invalid parameters provided");
      expect(() => evaluatePartitionBalanceRatio(baseContext, 1.1)).toThrow("Invalid parameters provided");
    });

    it("accepts boundary values for largestPartitionShare (0 and 1)", () => {
      const res0 = evaluatePartitionBalanceRatio(baseContext, 0);
      expect(res0.triggered).toBe(false);
      expect(res0.score).toBe(0);

      const res1 = evaluatePartitionBalanceRatio(baseContext, 1);
      expect(res1.triggered).toBe(true);
      expect(res1.score).toBe(20);
    });

    it("returns untriggered result when largestPartitionShare <= 0.8", () => {
      const res = evaluatePartitionBalanceRatio(baseContext, 0.8);
      expect(res).toEqual({
        ruleId: "RULE-DIST-PARTITION",
        ruleName: "Partition Distribution Balance Rule",
        triggered: false,
        score: 0,
        reason: "Partition distribution balanced"
      });

      const resLow = evaluatePartitionBalanceRatio(baseContext, 0.4);
      expect(resLow.triggered).toBe(false);
      expect(resLow.score).toBe(0);
    });

    it("returns triggered result when largestPartitionShare > 0.8", () => {
      const res = evaluatePartitionBalanceRatio(baseContext, 0.85);
      expect(res).toEqual({
        ruleId: "RULE-DIST-PARTITION",
        ruleName: "Partition Distribution Balance Rule",
        triggered: true,
        score: 20,
        reason: "Skewed evaluation load across partitions: 85% in single node"
      });
    });
  });

  describe("evaluateDistributedHeartbeatTimeout", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateDistributedHeartbeatTimeout(null, 10)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateDistributedHeartbeatTimeout(undefined, 10)).toThrow("Invalid parameters provided");
    });

    it("throws an error when lastHeartbeatSeconds is negative (< 0)", () => {
      expect(() => evaluateDistributedHeartbeatTimeout(baseContext, -1)).toThrow("Invalid parameters provided");
    });

    it("accepts heartbeat of 0 seconds", () => {
      const res = evaluateDistributedHeartbeatTimeout(baseContext, 0);
      expect(res.triggered).toBe(false);
      expect(res.score).toBe(0);
    });

    it("returns untriggered result when lastHeartbeatSeconds <= 30", () => {
      const res = evaluateDistributedHeartbeatTimeout(baseContext, 30);
      expect(res).toEqual({
        ruleId: "RULE-DIST-HEARTBEAT",
        ruleName: "Distributed Node Heartbeat Rule",
        triggered: false,
        score: 0,
        reason: "Distributed nodes healthy"
      });
    });

    it("returns triggered result when lastHeartbeatSeconds > 30", () => {
      const res = evaluateDistributedHeartbeatTimeout(baseContext, 45);
      expect(res).toEqual({
        ruleId: "RULE-DIST-HEARTBEAT",
        ruleName: "Distributed Node Heartbeat Rule",
        triggered: true,
        score: 45,
        reason: "Worker node heartbeat delayed: 45 seconds"
      });
    });
  });

  describe("evaluateReplicationLagThreshold", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateReplicationLagThreshold(null, 500)).toThrow("Invalid parameters provided");
      // @ts-ignore
      expect(() => evaluateReplicationLagThreshold(undefined, 500)).toThrow("Invalid parameters provided");
    });

    it("throws an error when replicationLagMs is negative (< 0)", () => {
      expect(() => evaluateReplicationLagThreshold(baseContext, -1)).toThrow("Invalid parameters provided");
    });

    it("accepts replication lag of 0 ms", () => {
      const res = evaluateReplicationLagThreshold(baseContext, 0);
      expect(res.triggered).toBe(false);
      expect(res.score).toBe(0);
    });

    it("returns untriggered result when replicationLagMs <= 1000", () => {
      const res = evaluateReplicationLagThreshold(baseContext, 1000);
      expect(res).toEqual({
        ruleId: "RULE-DIST-REPL",
        ruleName: "State Replication Lag Rule",
        triggered: false,
        score: 0,
        reason: "Replication lag within tolerance"
      });
    });

    it("returns triggered result when replicationLagMs > 1000", () => {
      const res = evaluateReplicationLagThreshold(baseContext, 1500);
      expect(res).toEqual({
        ruleId: "RULE-DIST-REPL",
        ruleName: "State Replication Lag Rule",
        triggered: true,
        score: 30,
        reason: "Rule state replication lag high: 1500 ms"
      });
    });
  });
});
