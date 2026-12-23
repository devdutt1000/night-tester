import { describe, it, expect } from "vitest";
import {
  evaluateAffiliateCodeRisk,
  evaluateSelfReferralCheck,
  evaluateAffiliateVelocity
} from "../src/fraud-affiliate-fraud.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-affiliate-fraud", () => {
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

  describe("evaluateAffiliateCodeRisk", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateAffiliateCodeRisk(null, "SUSP-123")).toThrow(
        "Invalid context or affiliateId provided"
      );
      // @ts-ignore
      expect(() => evaluateAffiliateCodeRisk(undefined, "SUSP-123")).toThrow(
        "Invalid context or affiliateId provided"
      );
    });

    it("throws an error when affiliateId is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateAffiliateCodeRisk(baseContext, null)).toThrow(
        "Invalid context or affiliateId provided"
      );
      // @ts-ignore
      expect(() => evaluateAffiliateCodeRisk(baseContext, undefined)).toThrow(
        "Invalid context or affiliateId provided"
      );
      // @ts-ignore
      expect(() => evaluateAffiliateCodeRisk(baseContext, "")).toThrow(
        "Invalid context or affiliateId provided"
      );
    });

    it("returns untriggered result for standard affiliate codes", () => {
      const result = evaluateAffiliateCodeRisk(baseContext, "AFF-STANDARD-123");
      expect(result).toEqual({
        ruleId: "RULE-AFF-RISK",
        ruleName: "Affiliate Traffic Risk Rule",
        triggered: false,
        score: 0,
        reason: "Affiliate code is standard"
      });
    });

    it("returns triggered result with score 35 when affiliateId starts with SUSP-", () => {
      const result = evaluateAffiliateCodeRisk(baseContext, "SUSP-PROMO-99");
      expect(result).toEqual({
        ruleId: "RULE-AFF-RISK",
        ruleName: "Affiliate Traffic Risk Rule",
        triggered: true,
        score: 35,
        reason: "Affiliate ID SUSP-PROMO-99 flagged for suspicious referral traffic"
      });
    });

    it("returns triggered result with score 35 when affiliateId is AFF-FLAGGED-01", () => {
      const result = evaluateAffiliateCodeRisk(baseContext, "AFF-FLAGGED-01");
      expect(result).toEqual({
        ruleId: "RULE-AFF-RISK",
        ruleName: "Affiliate Traffic Risk Rule",
        triggered: true,
        score: 35,
        reason: "Affiliate ID AFF-FLAGGED-01 flagged for suspicious referral traffic"
      });
    });
  });

  describe("evaluateSelfReferralCheck", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateSelfReferralCheck(null, "user-456")).toThrow(
        "Invalid parameters provided"
      );
      // @ts-ignore
      expect(() => evaluateSelfReferralCheck(undefined, "user-456")).toThrow(
        "Invalid parameters provided"
      );
    });

    it("throws an error when affiliateUserId is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateSelfReferralCheck(baseContext, null)).toThrow(
        "Invalid parameters provided"
      );
      // @ts-ignore
      expect(() => evaluateSelfReferralCheck(baseContext, undefined)).toThrow(
        "Invalid parameters provided"
      );
      // @ts-ignore
      expect(() => evaluateSelfReferralCheck(baseContext, "")).toThrow(
        "Invalid parameters provided"
      );
    });

    it("returns untriggered result when context.userId does not match affiliateUserId", () => {
      const result = evaluateSelfReferralCheck(baseContext, "user-999");
      expect(result).toEqual({
        ruleId: "RULE-AFF-SELF",
        ruleName: "Self-Referral Detection Rule",
        triggered: false,
        score: 0,
        reason: "No self-referral detected"
      });
    });

    it("returns triggered result with score 50 when context.userId matches affiliateUserId", () => {
      const result = evaluateSelfReferralCheck(baseContext, "user-456");
      expect(result).toEqual({
        ruleId: "RULE-AFF-SELF",
        ruleName: "Self-Referral Detection Rule",
        triggered: true,
        score: 50,
        reason: "User is attempting to earn commission/bonus via self-referral"
      });
    });
  });

  describe("evaluateAffiliateVelocity", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateAffiliateVelocity(null, 5)).toThrow(
        "Invalid parameters provided"
      );
      // @ts-ignore
      expect(() => evaluateAffiliateVelocity(undefined, 5)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("throws an error when referralCountToday is negative", () => {
      expect(() => evaluateAffiliateVelocity(baseContext, -1)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("accepts referralCountToday of 0", () => {
      const result = evaluateAffiliateVelocity(baseContext, 0);
      expect(result).toEqual({
        ruleId: "RULE-AFF-VEL",
        ruleName: "Affiliate Referral Velocity Rule",
        triggered: false,
        score: 0,
        reason: "Referral velocity normal"
      });
    });

    it("returns untriggered result when referralCountToday is 20 or below", () => {
      const result = evaluateAffiliateVelocity(baseContext, 20);
      expect(result).toEqual({
        ruleId: "RULE-AFF-VEL",
        ruleName: "Affiliate Referral Velocity Rule",
        triggered: false,
        score: 0,
        reason: "Referral velocity normal"
      });
    });

    it("returns triggered result with score 40 when referralCountToday is above 20", () => {
      const result = evaluateAffiliateVelocity(baseContext, 21);
      expect(result).toEqual({
        ruleId: "RULE-AFF-VEL",
        ruleName: "Affiliate Referral Velocity Rule",
        triggered: true,
        score: 40,
        reason: "Abnormal referral velocity: 21 referrals today"
      });
    });
  });
});
