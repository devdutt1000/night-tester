import { describe, it, expect } from "vitest";
import {
  calculateRefundAmount,
  validateRefundReason,
  formatRefundReceipt,
} from "../src/billing-refunds-calc.js";

describe("billing-refunds-calc", () => {
  describe("calculateRefundAmount", () => {
    it("should calculate correct refund amount", () => {
      expect(calculateRefundAmount(10000, 50)).toBe(5000);
      expect(calculateRefundAmount(10000, 100)).toBe(10000);
      expect(calculateRefundAmount(10000, 0)).toBe(0);
      expect(calculateRefundAmount(3333, 33)).toBe(1100);
    });

    it("should throw error for invalid parameters", () => {
      expect(() => calculateRefundAmount(-1, 50)).toThrow(
        "Invalid refund calculation parameters"
      );
      expect(() => calculateRefundAmount(10000, -0.1)).toThrow(
        "Invalid refund calculation parameters"
      );
      expect(() => calculateRefundAmount(10000, 100.1)).toThrow(
        "Invalid refund calculation parameters"
      );
    });
  });

  describe("validateRefundReason", () => {
    it("should validate allowed refund reasons", () => {
      expect(validateRefundReason("duplicate")).toBe(true);
      expect(validateRefundReason("fraudulent")).toBe(true);
      expect(validateRefundReason("requested_by_customer")).toBe(true);
      expect(validateRefundReason("other")).toBe(true);
    });

    it("should throw error for invalid refund reasons", () => {
      expect(() => validateRefundReason("unknown")).toThrow(
        "Invalid refund reason"
      );
      expect(() => validateRefundReason("")).toThrow(
        "Invalid refund reason"
      );
    });
  });

  describe("formatRefundReceipt", () => {
    it("should format receipt correctly", () => {
      expect(formatRefundReceipt("ref_123", 10000)).toBe(
        "Refund receipt ref_123: $100.00 returned"
      );
      expect(formatRefundReceipt("abc", 50)).toBe(
        "Refund receipt abc: $0.50 returned"
      );
      expect(formatRefundReceipt("xyz", 0)).toBe(
        "Refund receipt xyz: $0.00 returned"
      );
    });

    it("should throw error if refundId is missing", () => {
      expect(() => formatRefundReceipt("", 10000)).toThrow(
        "Refund ID required"
      );
    });
  });
});
