import { describe, it, expect } from "vitest";
import {
  validateCardNumber,
  validateCardExpiry,
  validateCVV,
  validatePaymentDetails,
  type PaymentDetails,
} from "../src/payments-validation.js";

// Appends the Luhn check digit to a payload so the full number is valid.
function withLuhnCheck(payload: string): string {
  let sum = 0;
  let double = true;
  for (let i = payload.length - 1; i >= 0; i--) {
    let d = Number(payload[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return payload + String((10 - (sum % 10)) % 10);
}

function makeDetails(overrides: Partial<PaymentDetails> = {}): PaymentDetails {
  return {
    cardNumber: "4111111111111111",
    cardHolder: "Jane Doe",
    expiryMonth: 12,
    expiryYear: 2030,
    cvv: "123",
    ...overrides,
  };
}

describe("payments-validation", () => {
  describe("validateCardNumber", () => {
    it("returns false for null, undefined, non-string and empty inputs", () => {
      expect(validateCardNumber(null as unknown as string)).toBe(false);
      expect(validateCardNumber(undefined as unknown as string)).toBe(false);
      expect(validateCardNumber(4111111111111111 as unknown as string)).toBe(false);
      expect(validateCardNumber("")).toBe(false);
    });

    it("returns true for valid Luhn numbers of common card lengths", () => {
      expect(validateCardNumber("4111111111111111")).toBe(true); // 16 digits
      expect(validateCardNumber("378282246310005")).toBe(true); // 15 digits (Amex)
      expect(validateCardNumber(withLuhnCheck("422222222222"))).toBe(true); // 13 digits
      expect(validateCardNumber(withLuhnCheck("600000000000000000"))).toBe(true); // 19 digits
    });

    it("ignores whitespace, including leading, trailing, tabs and newlines", () => {
      expect(validateCardNumber("4111 1111 1111 1111")).toBe(true);
      expect(validateCardNumber("  4111111111111111  ")).toBe(true);
      expect(validateCardNumber("4111\t1111\n1111 1111")).toBe(true);
    });

    it("returns false for numbers shorter than 13 or longer than 19 digits", () => {
      expect(validateCardNumber("411111111111")).toBe(false); // 12 digits
      expect(validateCardNumber(withLuhnCheck("600000000000000000") + "0")).toBe(false); // 20 digits
    });

    it("returns false for non-digit characters", () => {
      expect(validateCardNumber("4111-1111-1111-1111")).toBe(false);
      expect(validateCardNumber("4111111111111abc")).toBe(false);
      expect(validateCardNumber("+4111111111111111")).toBe(false);
    });

    it("returns false when the Luhn checksum fails", () => {
      expect(validateCardNumber("4111111111111112")).toBe(false);
      expect(validateCardNumber("378282246310006")).toBe(false);
    });

    it("accepts an all-zero 16-digit number because its Luhn sum is zero", () => {
      expect(validateCardNumber("0000000000000000")).toBe(true);
    });
  });

  describe("validateCardExpiry", () => {
    it("returns false for months outside 1-12", () => {
      expect(validateCardExpiry(0, 2030)).toBe(false);
      expect(validateCardExpiry(13, 2030)).toBe(false);
      expect(validateCardExpiry(-1, 2030)).toBe(false);
    });

    it("accepts months 1 and 12 at the boundaries", () => {
      expect(validateCardExpiry(1, 2030)).toBe(true);
      expect(validateCardExpiry(12, 2030)).toBe(true);
    });

    it("returns false for years outside 2024-2035", () => {
      expect(validateCardExpiry(6, 2023)).toBe(false);
      expect(validateCardExpiry(6, 2036)).toBe(false);
    });

    it("accepts years 2024 and 2035 at the boundaries", () => {
      expect(validateCardExpiry(6, 2024)).toBe(true);
      expect(validateCardExpiry(6, 2035)).toBe(true);
    });

    it("returns false when both month and year are invalid", () => {
      expect(validateCardExpiry(0, 1999)).toBe(false);
    });
  });

  describe("validateCVV", () => {
    it("returns false for null, undefined, non-string and empty inputs", () => {
      expect(validateCVV(null as unknown as string)).toBe(false);
      expect(validateCVV(undefined as unknown as string)).toBe(false);
      expect(validateCVV(123 as unknown as string)).toBe(false);
      expect(validateCVV("")).toBe(false);
    });

    it("accepts 3- and 4-digit CVVs", () => {
      expect(validateCVV("123")).toBe(true);
      expect(validateCVV("1234")).toBe(true);
    });

    it("trims surrounding whitespace before checking digits", () => {
      expect(validateCVV("  123  ")).toBe(true);
      expect(validateCVV("1234\n")).toBe(true);
    });

    it("returns false for lengths other than 3 or 4", () => {
      expect(validateCVV("12")).toBe(false);
      expect(validateCVV("12345")).toBe(false);
    });

    it("returns false for non-digit content or internal spaces", () => {
      expect(validateCVV("abc")).toBe(false);
      expect(validateCVV("12a")).toBe(false);
      expect(validateCVV("12 3")).toBe(false);
    });
  });

  describe("validatePaymentDetails", () => {
    it("returns valid for a complete, valid set of details", () => {
      expect(validatePaymentDetails(makeDetails())).toEqual({ valid: true });
    });

    it("accepts a cardholder name with surrounding whitespace", () => {
      expect(validatePaymentDetails(makeDetails({ cardHolder: "  Jane Doe  " }))).toEqual({
        valid: true,
      });
    });

    it("reports an invalid card number", () => {
      expect(validatePaymentDetails(makeDetails({ cardNumber: "4111111111111112" }))).toEqual({
        valid: false,
        error: "Invalid card number",
      });
    });

    it("reports an invalid card expiration for a bad month", () => {
      expect(validatePaymentDetails(makeDetails({ expiryMonth: 13 }))).toEqual({
        valid: false,
        error: "Invalid card expiration",
      });
    });

    it("reports an invalid card expiration for a year out of range", () => {
      expect(validatePaymentDetails(makeDetails({ expiryYear: 2040 }))).toEqual({
        valid: false,
        error: "Invalid card expiration",
      });
    });

    it("reports an invalid CVV format", () => {
      expect(validatePaymentDetails(makeDetails({ cvv: "12" }))).toEqual({
        valid: false,
        error: "Invalid CVV format",
      });
    });

    it("reports a missing cardholder name for empty or whitespace-only values", () => {
      expect(validatePaymentDetails(makeDetails({ cardHolder: "" }))).toEqual({
        valid: false,
        error: "Cardholder name is required",
      });
      expect(validatePaymentDetails(makeDetails({ cardHolder: "   " }))).toEqual({
        valid: false,
        error: "Cardholder name is required",
      });
    });

    it("returns the first failing check when several fields are invalid", () => {
      expect(
        validatePaymentDetails(
          makeDetails({ cardNumber: "4111111111111112", expiryMonth: 13, cvv: "1", cardHolder: "" }),
        ),
      ).toEqual({ valid: false, error: "Invalid card number" });
      expect(
        validatePaymentDetails(makeDetails({ expiryMonth: 13, cvv: "1", cardHolder: "" })),
      ).toEqual({ valid: false, error: "Invalid card expiration" });
      expect(validatePaymentDetails(makeDetails({ cvv: "1", cardHolder: "" }))).toEqual({
        valid: false,
        error: "Invalid CVV format",
      });
    });
  });
});
