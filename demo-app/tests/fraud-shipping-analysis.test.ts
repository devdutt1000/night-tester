import { describe, it, expect } from "vitest";
import { 
  evaluateShippingVelocityAnomaly, 
  evaluateAddressNormalizationRisk, 
  evaluateCommercialRecipientMismatch 
} from "../src/fraud-shipping-analysis.js";
import { TransactionContext } from "../src/fraud-types.js";

const baseContext: TransactionContext = { transactionId: "tx-123" } as TransactionContext;

describe("fraud-shipping-analysis", () => {
  describe("evaluateShippingVelocityAnomaly", () => {
    it("throws error for invalid parameters", () => {
      expect(() => evaluateShippingVelocityAnomaly(null as any, 1)).toThrow("Invalid parameters provided");
      expect(() => evaluateShippingVelocityAnomaly(baseContext, -1)).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result for low velocity", () => {
      const res = evaluateShippingVelocityAnomaly(baseContext, 3);
      expect(res).toEqual({
        ruleId: "RULE-SHIP-VEL",
        ruleName: "Shipping Address Velocity Rule",
        triggered: false,
        score: 0,
        reason: "Shipping address velocity normal"
      });
    });

    it("returns triggered result for high velocity", () => {
      const res = evaluateShippingVelocityAnomaly(baseContext, 6);
      expect(res).toEqual({
        ruleId: "RULE-SHIP-VEL",
        ruleName: "Shipping Address Velocity Rule",
        triggered: true,
        score: 45,
        reason: "High volume of orders shipped to same address: 6 in 24h"
      });
    });
  });

  describe("evaluateAddressNormalizationRisk", () => {
    it("throws error for invalid parameters", () => {
      expect(() => evaluateAddressNormalizationRisk(null as any, true)).toThrow("Invalid parameters provided");
      expect(() => evaluateAddressNormalizationRisk(baseContext, "true" as any)).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when hasNormalizationWarning is false", () => {
      const res = evaluateAddressNormalizationRisk(baseContext, false);
      expect(res).toEqual({
        ruleId: "RULE-SHIP-NORM",
        ruleName: "Address Normalization Warning Rule",
        triggered: false,
        score: 0,
        reason: "Shipping address normalized successfully"
      });
    });

    it("returns triggered result when hasNormalizationWarning is true", () => {
      const res = evaluateAddressNormalizationRisk(baseContext, true);
      expect(res).toEqual({
        ruleId: "RULE-SHIP-NORM",
        ruleName: "Address Normalization Warning Rule",
        triggered: true,
        score: 15,
        reason: "Address normalization returned corrected suite/street formatting warnings"
      });
    });
  });

  describe("evaluateCommercialRecipientMismatch", () => {
    it("throws error for invalid parameters", () => {
      expect(() => evaluateCommercialRecipientMismatch(null as any, true, "B2C_RETAIL")).toThrow("Invalid parameters provided");
      expect(() => evaluateCommercialRecipientMismatch(baseContext, "true" as any, "B2C_RETAIL")).toThrow("Invalid parameters provided");
      expect(() => evaluateCommercialRecipientMismatch(baseContext, true, "")).toThrow("Invalid parameters provided");
    });

    it("returns untriggered result when address is residential", () => {
      const res = evaluateCommercialRecipientMismatch(baseContext, true, "B2C_RETAIL");
      expect(res).toEqual({
        ruleId: "RULE-SHIP-TYPE",
        ruleName: "Commercial Recipient Mismatch Rule",
        triggered: false,
        score: 0,
        reason: "Recipient address type matches merchant model"
      });
    });

    it("returns untriggered result for non-B2C_RETAIL merchant", () => {
      const res = evaluateCommercialRecipientMismatch(baseContext, false, "B2B_WHOLESALE");
      expect(res).toEqual({
        ruleId: "RULE-SHIP-TYPE",
        ruleName: "Commercial Recipient Mismatch Rule",
        triggered: false,
        score: 0,
        reason: "Recipient address type matches merchant model"
      });
    });

    it("returns triggered result for commercial address with B2C_RETAIL merchant", () => {
      const res = evaluateCommercialRecipientMismatch(baseContext, false, "B2C_RETAIL");
      expect(res).toEqual({
        ruleId: "RULE-SHIP-TYPE",
        ruleName: "Commercial Recipient Mismatch Rule",
        triggered: true,
        score: 20,
        reason: "Commercial address used for high-risk B2C retail consumer order"
      });
    });
  });
});
