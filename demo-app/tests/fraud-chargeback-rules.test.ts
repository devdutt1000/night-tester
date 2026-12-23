import { describe, it, expect } from "vitest";
import {
  evaluateChargebackHistory,
  evaluateIpChargebackRate,
  evaluateBinChargebackRisk,
} from "../src/fraud-chargeback-rules.js";
import { TransactionContext } from "../src/fraud-types.js";

const baseContext: TransactionContext = {
  transactionId: "tx-cb-1",
  userId: "user-cb-1",
  amount: 150,
  currency: "USD",
  ipAddress: "192.168.1.1",
  deviceFingerprint: "device-cb-1",
  billingCountry: "US",
  shippingCountry: "US",
  cardBin: "123456",
  timestamp: new Date().toISOString(),
  merchantId: "merch-1",
};

describe("fraud-chargeback-rules", () => {
  describe("evaluateChargebackHistory", () => {
    it("throws error when context is missing or null", () => {
      expect(() => evaluateChargebackHistory(null as any, 0)).toThrow(
        "Invalid context or userChargebackCount provided to evaluateChargebackHistory"
      );
      expect(() => evaluateChargebackHistory(undefined as any, 0)).toThrow(
        "Invalid context or userChargebackCount provided to evaluateChargebackHistory"
      );
    });

    it("throws error when userChargebackCount is negative", () => {
      expect(() => evaluateChargebackHistory(baseContext, -1)).toThrow(
        "Invalid context or userChargebackCount provided to evaluateChargebackHistory"
      );
    });

    it("triggers high chargeback rule when userChargebackCount >= 3", () => {
      const result3 = evaluateChargebackHistory(baseContext, 3);
      expect(result3).toEqual({
        ruleId: "RULE-CB-HISTORY",
        ruleName: "User Chargeback History Rule",
        triggered: true,
        score: 75,
        reason: "User has high past chargeback count: 3",
      });

      const result5 = evaluateChargebackHistory(baseContext, 5);
      expect(result5).toEqual({
        ruleId: "RULE-CB-HISTORY",
        ruleName: "User Chargeback History Rule",
        triggered: true,
        score: 75,
        reason: "User has high past chargeback count: 5",
      });
    });

    it("triggers prior chargebacks rule when 0 < userChargebackCount < 3", () => {
      const result1 = evaluateChargebackHistory(baseContext, 1);
      expect(result1).toEqual({
        ruleId: "RULE-CB-HISTORY",
        ruleName: "User Chargeback History Rule",
        triggered: true,
        score: 40,
        reason: "User has prior chargebacks: 1",
      });

      const result2 = evaluateChargebackHistory(baseContext, 2);
      expect(result2).toEqual({
        ruleId: "RULE-CB-HISTORY",
        ruleName: "User Chargeback History Rule",
        triggered: true,
        score: 40,
        reason: "User has prior chargebacks: 2",
      });
    });

    it("does not trigger when userChargebackCount is 0", () => {
      const result = evaluateChargebackHistory(baseContext, 0);
      expect(result).toEqual({
        ruleId: "RULE-CB-HISTORY",
        ruleName: "User Chargeback History Rule",
        triggered: false,
        score: 0,
        reason: "No prior chargebacks recorded for user",
      });
    });
  });

  describe("evaluateIpChargebackRate", () => {
    it("throws error when context is missing or null", () => {
      expect(() => evaluateIpChargebackRate(null as any, 0.05)).toThrow(
        "Invalid context or ipChargebackRate (must be between 0 and 1)"
      );
      expect(() => evaluateIpChargebackRate(undefined as any, 0.05)).toThrow(
        "Invalid context or ipChargebackRate (must be between 0 and 1)"
      );
    });

    it("throws error when ipChargebackRate is out of bounds (< 0 or > 1)", () => {
      expect(() => evaluateIpChargebackRate(baseContext, -0.01)).toThrow(
        "Invalid context or ipChargebackRate (must be between 0 and 1)"
      );
      expect(() => evaluateIpChargebackRate(baseContext, 1.05)).toThrow(
        "Invalid context or ipChargebackRate (must be between 0 and 1)"
      );
    });

    it("triggers excessive rate when ipChargebackRate > 0.15", () => {
      const result = evaluateIpChargebackRate(baseContext, 0.16);
      expect(result).toEqual({
        ruleId: "RULE-CB-IP-RATE",
        ruleName: "IP Chargeback Rate Rule",
        triggered: true,
        score: 60,
        reason: "IP address has excessive chargeback rate: 16.0%",
      });
    });

    it("triggers elevated rate when 0.05 < ipChargebackRate <= 0.15", () => {
      const result = evaluateIpChargebackRate(baseContext, 0.10);
      expect(result).toEqual({
        ruleId: "RULE-CB-IP-RATE",
        ruleName: "IP Chargeback Rate Rule",
        triggered: true,
        score: 30,
        reason: "IP address has elevated chargeback rate: 10.0%",
      });

      const resultEdge = evaluateIpChargebackRate(baseContext, 0.051);
      expect(resultEdge.triggered).toBe(true);
      expect(resultEdge.score).toBe(30);
    });

    it("does not trigger when ipChargebackRate <= 0.05", () => {
      const result = evaluateIpChargebackRate(baseContext, 0.05);
      expect(result).toEqual({
        ruleId: "RULE-CB-IP-RATE",
        ruleName: "IP Chargeback Rate Rule",
        triggered: false,
        score: 0,
        reason: "IP chargeback rate within normal limits",
      });

      const resultZero = evaluateIpChargebackRate(baseContext, 0);
      expect(resultZero).toEqual({
        ruleId: "RULE-CB-IP-RATE",
        ruleName: "IP Chargeback Rate Rule",
        triggered: false,
        score: 0,
        reason: "IP chargeback rate within normal limits",
      });
    });
  });

  describe("evaluateBinChargebackRisk", () => {
    it("throws error when context is missing or null", () => {
      expect(() => evaluateBinChargebackRisk(null as any, 0.05)).toThrow(
        "Invalid context or binChargebackRate provided"
      );
      expect(() => evaluateBinChargebackRisk(undefined as any, 0.05)).toThrow(
        "Invalid context or binChargebackRate provided"
      );
    });

    it("throws error when binChargebackRate is out of bounds (< 0 or > 1)", () => {
      expect(() => evaluateBinChargebackRisk(baseContext, -0.1)).toThrow(
        "Invalid context or binChargebackRate provided"
      );
      expect(() => evaluateBinChargebackRisk(baseContext, 1.2)).toThrow(
        "Invalid context or binChargebackRate provided"
      );
    });

    it("triggers high dispute/chargeback rate when binChargebackRate > 0.10", () => {
      const result = evaluateBinChargebackRisk(baseContext, 0.12);
      expect(result).toEqual({
        ruleId: "RULE-CB-BIN-RISK",
        ruleName: "BIN Chargeback Risk Rule",
        triggered: true,
        score: 50,
        reason: "Card BIN has high dispute/chargeback rate: 12.0%",
      });
    });

    it("does not trigger when binChargebackRate <= 0.10", () => {
      const result = evaluateBinChargebackRisk(baseContext, 0.10);
      expect(result).toEqual({
        ruleId: "RULE-CB-BIN-RISK",
        ruleName: "BIN Chargeback Risk Rule",
        triggered: false,
        score: 0,
        reason: "BIN chargeback rate is normal",
      });

      const resultZero = evaluateBinChargebackRisk(baseContext, 0);
      expect(resultZero).toEqual({
        ruleId: "RULE-CB-BIN-RISK",
        ruleName: "BIN Chargeback Risk Rule",
        triggered: false,
        score: 0,
        reason: "BIN chargeback rate is normal",
      });
    });
  });
});
