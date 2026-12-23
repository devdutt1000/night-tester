import { describe, it, expect } from "vitest";
import {
  evaluatePaymentMethodDiscount,
  validatePaymentMethod,
  calculatePaymentDiscountTotal
} from "../src/promotions-payment.js";

describe("promotions-payment", () => {
  describe("evaluatePaymentMethodDiscount", () => {
    const supported: Record<string, number> = { card: 5, paypal: 10, cash: 0 };

    describe("parameter validation", () => {
      it("throws when paymentMethod is empty", () => {
        expect(() => evaluatePaymentMethodDiscount("", 100, supported)).toThrow(
          "Invalid payment method parameters"
        );
      });

      it("throws when paymentMethod is undefined", () => {
        expect(() =>
          evaluatePaymentMethodDiscount(undefined as unknown as string, 100, supported)
        ).toThrow("Invalid payment method parameters");
      });

      it("throws when subtotal is negative", () => {
        expect(() => evaluatePaymentMethodDiscount("card", -1, supported)).toThrow(
          "Invalid payment method parameters"
        );
      });

      it("throws when supportedMethods is missing", () => {
        expect(() =>
          evaluatePaymentMethodDiscount("card", 100, undefined as unknown as Record<string, number>)
        ).toThrow("Invalid payment method parameters");
      });
    });

    describe("discount calculation", () => {
      it("applies the percentage for a supported method", () => {
        expect(evaluatePaymentMethodDiscount("card", 200, supported)).toBe(10);
      });

      it("normalizes case and surrounding whitespace before lookup", () => {
        expect(evaluatePaymentMethodDiscount("  PayPal  ", 200, supported)).toBe(20);
      });

      it("returns 0 for an unsupported method", () => {
        expect(evaluatePaymentMethodDiscount("bitcoin", 200, supported)).toBe(0);
      });

      it("returns 0 when the method is whitespace only", () => {
        expect(evaluatePaymentMethodDiscount("   ", 200, supported)).toBe(0);
      });

      it("returns 0 for a supported method with a 0% rate", () => {
        expect(evaluatePaymentMethodDiscount("cash", 200, supported)).toBe(0);
      });

      it("returns 0 when subtotal is 0", () => {
        expect(evaluatePaymentMethodDiscount("card", 0, supported)).toBe(0);
      });

      it("returns a fractional discount without rounding", () => {
        expect(evaluatePaymentMethodDiscount("card", 19.99, supported)).toBeCloseTo(0.9995, 10);
      });
    });
  });

  describe("validatePaymentMethod", () => {
    const allowed = ["Card", "PayPal"];

    describe("parameter validation", () => {
      it("throws when method is empty", () => {
        expect(() => validatePaymentMethod("", allowed)).toThrow(
          "Method and allowedMethods required"
        );
      });

      it("throws when method is undefined", () => {
        expect(() =>
          validatePaymentMethod(undefined as unknown as string, allowed)
        ).toThrow("Method and allowedMethods required");
      });

      it("throws when allowedMethods is missing", () => {
        expect(() =>
          validatePaymentMethod("card", undefined as unknown as string[])
        ).toThrow("Method and allowedMethods required");
      });
    });

    describe("membership check", () => {
      it("returns true for an exact match", () => {
        expect(validatePaymentMethod("card", ["card"])).toBe(true);
      });

      it("matches case-insensitively in both directions", () => {
        expect(validatePaymentMethod("PAYPAL", ["paypal"])).toBe(true);
        expect(validatePaymentMethod("card", ["CARD"])).toBe(true);
      });

      it("trims whitespace around the method", () => {
        expect(validatePaymentMethod("  card \t", allowed)).toBe(true);
      });

      it("returns false when the method is not allowed", () => {
        expect(validatePaymentMethod("cash", allowed)).toBe(false);
      });

      it("returns false when allowedMethods is empty", () => {
        expect(validatePaymentMethod("card", [])).toBe(false);
      });

      it("returns false for a whitespace-only method", () => {
        expect(validatePaymentMethod("   ", allowed)).toBe(false);
      });
    });
  });

  describe("calculatePaymentDiscountTotal", () => {
    describe("parameter validation", () => {
      it("throws when subtotal is negative", () => {
        expect(() => calculatePaymentDiscountTotal(-0.01, 10)).toThrow(
          "Invalid subtotal or percentage"
        );
      });

      it("throws when percentage is negative", () => {
        expect(() => calculatePaymentDiscountTotal(100, -1)).toThrow(
          "Invalid subtotal or percentage"
        );
      });
    });

    describe("discount calculation", () => {
      it("computes subtotal times percentage divided by 100", () => {
        expect(calculatePaymentDiscountTotal(250, 8)).toBe(20);
      });

      it("returns 0 when percentage is 0", () => {
        expect(calculatePaymentDiscountTotal(250, 0)).toBe(0);
      });

      it("returns 0 when subtotal is 0", () => {
        expect(calculatePaymentDiscountTotal(0, 15)).toBe(0);
      });

      it("returns the full subtotal at 100%", () => {
        expect(calculatePaymentDiscountTotal(75, 100)).toBe(75);
      });

      it("returns a fractional result for non-integer inputs", () => {
        expect(calculatePaymentDiscountTotal(19.99, 15)).toBeCloseTo(2.9985, 10);
      });
    });
  });
});
