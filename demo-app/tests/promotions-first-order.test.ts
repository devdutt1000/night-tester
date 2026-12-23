import { describe, it, expect } from "vitest";
import {
  evaluateFirstOrderBonus,
  validateFirstOrderEligibility,
  calculateFirstOrderTotal
} from "../src/promotions-first-order.js";

describe("promotions-first-order", () => {
  describe("evaluateFirstOrderBonus", () => {
    describe("parameter validation", () => {
      it("throws when orderCount is negative", () => {
        expect(() => evaluateFirstOrderBonus(-1, 10)).toThrow(
          "Order count and bonus amount must be non-negative"
        );
      });

      it("throws when bonusAmount is negative", () => {
        expect(() => evaluateFirstOrderBonus(0, -5)).toThrow(
          "Order count and bonus amount must be non-negative"
        );
      });

      it("throws when both arguments are negative", () => {
        expect(() => evaluateFirstOrderBonus(-2, -5)).toThrow(
          "Order count and bonus amount must be non-negative"
        );
      });
    });

    describe("bonus application", () => {
      it("returns the bonus amount for a first order (orderCount 0)", () => {
        expect(evaluateFirstOrderBonus(0, 10)).toBe(10);
      });

      it("returns 0 when the bonus amount itself is 0 on a first order", () => {
        expect(evaluateFirstOrderBonus(0, 0)).toBe(0);
      });

      it("returns 0 for a repeat customer (orderCount 1)", () => {
        expect(evaluateFirstOrderBonus(1, 10)).toBe(0);
      });

      it("returns 0 for a customer with many prior orders", () => {
        expect(evaluateFirstOrderBonus(50, 10)).toBe(0);
      });

      it("returns 0 for a fractional orderCount greater than zero", () => {
        expect(evaluateFirstOrderBonus(0.5, 10)).toBe(0);
      });

      it("returns the exact fractional bonus amount on a first order", () => {
        expect(evaluateFirstOrderBonus(0, 2.25)).toBe(2.25);
      });

      it("returns 0 for NaN orderCount (neither negative nor equal to 0)", () => {
        expect(evaluateFirstOrderBonus(NaN, 10)).toBe(0);
      });
    });
  });

  describe("validateFirstOrderEligibility", () => {
    it("throws when orderCount is negative", () => {
      expect(() => validateFirstOrderEligibility(-1)).toThrow(
        "Order count cannot be negative"
      );
    });

    it("returns true when orderCount is 0", () => {
      expect(validateFirstOrderEligibility(0)).toBe(true);
    });

    it("returns false when orderCount is 1", () => {
      expect(validateFirstOrderEligibility(1)).toBe(false);
    });

    it("returns false for a large orderCount", () => {
      expect(validateFirstOrderEligibility(1000)).toBe(false);
    });

    it("returns false for a fractional orderCount greater than zero", () => {
      expect(validateFirstOrderEligibility(0.5)).toBe(false);
    });
  });

  describe("calculateFirstOrderTotal", () => {
    describe("parameter validation", () => {
      it("throws when subtotal is negative", () => {
        expect(() => calculateFirstOrderTotal(-1, 0)).toThrow(
          "Invalid subtotal or discount"
        );
      });

      it("throws when bonusDiscount is negative", () => {
        expect(() => calculateFirstOrderTotal(100, -1)).toThrow(
          "Invalid subtotal or discount"
        );
      });

      it("throws when both arguments are negative", () => {
        expect(() => calculateFirstOrderTotal(-10, -5)).toThrow(
          "Invalid subtotal or discount"
        );
      });
    });

    describe("total calculation", () => {
      it("subtracts the discount from the subtotal", () => {
        expect(calculateFirstOrderTotal(100, 10)).toBe(90);
      });

      it("returns the subtotal unchanged when discount is 0", () => {
        expect(calculateFirstOrderTotal(42.5, 0)).toBe(42.5);
      });

      it("returns 0 when discount equals subtotal", () => {
        expect(calculateFirstOrderTotal(25, 25)).toBe(0);
      });

      it("clamps to 0 when discount exceeds subtotal", () => {
        expect(calculateFirstOrderTotal(10, 25)).toBe(0);
      });

      it("returns 0 when both subtotal and discount are 0", () => {
        expect(calculateFirstOrderTotal(0, 0)).toBe(0);
      });

      it("returns 0 when subtotal is 0 and discount is positive", () => {
        expect(calculateFirstOrderTotal(0, 5)).toBe(0);
      });

      it("handles fractional amounts", () => {
        expect(calculateFirstOrderTotal(10.5, 2.25)).toBe(8.25);
      });
    });
  });
});
