import { describe, it, expect } from "vitest";
import {
  evaluateItemCountVelocity,
  evaluateDuplicateCartItems,
  evaluateCartValueDiscrepancy
} from "../src/fraud-cart-analysis.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-cart-analysis", () => {
  const baseContext: TransactionContext = {
    transactionId: "txn-123",
    userId: "user-456",
    amount: 150,
    currency: "USD",
    ipAddress: "192.168.1.1",
    deviceFingerprint: "device-xyz",
    billingCountry: "US",
    shippingCountry: "US",
    cardBin: "123456",
    timestamp: "2026-03-30T00:00:00Z",
    merchantId: "merchant-789"
  };

  describe("evaluateItemCountVelocity", () => {
    it("throws an error when context is missing, null, or itemCount <= 0", () => {
      // @ts-ignore
      expect(() => evaluateItemCountVelocity(null, 10)).toThrow(
        "Invalid context or itemCount provided"
      );
      // @ts-ignore
      expect(() => evaluateItemCountVelocity(undefined, 10)).toThrow(
        "Invalid context or itemCount provided"
      );
      expect(() => evaluateItemCountVelocity(baseContext, 0)).toThrow(
        "Invalid context or itemCount provided"
      );
      expect(() => evaluateItemCountVelocity(baseContext, -5)).toThrow(
        "Invalid context or itemCount provided"
      );
    });

    it("returns untriggered result when itemCount is normal (<= 20)", () => {
      const result = evaluateItemCountVelocity(baseContext, 10);
      expect(result).toEqual({
        ruleId: "RULE-CART-COUNT",
        ruleName: "Cart Item Quantity Rule",
        triggered: false,
        score: 0,
        reason: "Item quantity within normal range"
      });

      const resultEdge = evaluateItemCountVelocity(baseContext, 20);
      expect(resultEdge).toEqual({
        ruleId: "RULE-CART-COUNT",
        ruleName: "Cart Item Quantity Rule",
        triggered: false,
        score: 0,
        reason: "Item quantity within normal range"
      });
    });

    it("returns triggered result with score 30 when itemCount > 20", () => {
      const result = evaluateItemCountVelocity(baseContext, 21);
      expect(result).toEqual({
        ruleId: "RULE-CART-COUNT",
        ruleName: "Cart Item Quantity Rule",
        triggered: true,
        score: 30,
        reason: "Unusually large quantity of items in order: 21"
      });
    });
  });

  describe("evaluateDuplicateCartItems", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateDuplicateCartItems(null, true)).toThrow(
        "Invalid context provided"
      );
      // @ts-ignore
      expect(() => evaluateDuplicateCartItems(undefined, false)).toThrow(
        "Invalid context provided"
      );
    });

    it("returns untriggered result when hasDuplicates is false", () => {
      const result = evaluateDuplicateCartItems(baseContext, false);
      expect(result).toEqual({
        ruleId: "RULE-CART-DUP",
        ruleName: "Duplicate Cart Items Rule",
        triggered: false,
        score: 0,
        reason: "Cart items are unique or standard"
      });
    });

    it("returns triggered result with score 25 when hasDuplicates is true", () => {
      const result = evaluateDuplicateCartItems(baseContext, true);
      expect(result).toEqual({
        ruleId: "RULE-CART-DUP",
        ruleName: "Duplicate Cart Items Rule",
        triggered: true,
        score: 25,
        reason: "Cart contains multiple identical high-value units (reseller/carding pattern)"
      });
    });
  });

  describe("evaluateCartValueDiscrepancy", () => {
    it("throws an error when context is missing, null, or calculatedCartSum < 0", () => {
      // @ts-ignore
      expect(() => evaluateCartValueDiscrepancy(null, 150)).toThrow(
        "Invalid context or calculatedCartSum provided"
      );
      // @ts-ignore
      expect(() => evaluateCartValueDiscrepancy(undefined, 150)).toThrow(
        "Invalid context or calculatedCartSum provided"
      );
      expect(() => evaluateCartValueDiscrepancy(baseContext, -1)).toThrow(
        "Invalid context or calculatedCartSum provided"
      );
    });

    it("returns untriggered result when calculatedCartSum matches context.amount (within tolerance)", () => {
      const result = evaluateCartValueDiscrepancy(baseContext, 150);
      expect(result).toEqual({
        ruleId: "RULE-CART-DISC",
        ruleName: "Cart Value Discrepancy Rule",
        triggered: false,
        score: 0,
        reason: "Cart sum matches transaction amount"
      });

      const resultWithinTol = evaluateCartValueDiscrepancy(baseContext, 150.005);
      expect(resultWithinTol).toEqual({
        ruleId: "RULE-CART-DISC",
        ruleName: "Cart Value Discrepancy Rule",
        triggered: false,
        score: 0,
        reason: "Cart sum matches transaction amount"
      });
    });

    it("returns triggered result with score 45 when calculatedCartSum differs from context.amount by more than 0.01", () => {
      const result = evaluateCartValueDiscrepancy(baseContext, 200);
      expect(result).toEqual({
        ruleId: "RULE-CART-DISC",
        ruleName: "Cart Value Discrepancy Rule",
        triggered: true,
        score: 45,
        reason: "Amount discrepancy detected between stated amount (150) and cart sum (200)"
      });
    });
  });
});
