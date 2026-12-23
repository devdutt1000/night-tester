import { describe, it, expect } from "vitest";
import {
  computeScheduleInstallment,
  validateScheduleFrequency,
  formatScheduleInstallmentLabel
} from "../src/billing-schedules-installments.js";

describe("billing-schedules-installments", () => {
  describe("computeScheduleInstallment", () => {
    it("calculates installment amount correctly with no remainder", () => {
      expect(computeScheduleInstallment(100, 0, 4)).toBe(25);
      expect(computeScheduleInstallment(100, 1, 4)).toBe(25);
      expect(computeScheduleInstallment(100, 2, 4)).toBe(25);
      expect(computeScheduleInstallment(100, 3, 4)).toBe(25);
    });

    it("calculates installment amount correctly with remainder distributing extra cents", () => {
      // 10 / 3: base = 3, remainder = 1
      // index < 1 gets base + 1 (4), others get base (3)
      expect(computeScheduleInstallment(10, 0, 3)).toBe(4);
      expect(computeScheduleInstallment(10, 1, 3)).toBe(3);
      expect(computeScheduleInstallment(10, 2, 3)).toBe(3);

      // 100 / 3: base = 33, remainder = 1
      expect(computeScheduleInstallment(100, 0, 3)).toBe(34);
      expect(computeScheduleInstallment(100, 1, 3)).toBe(33);
      expect(computeScheduleInstallment(100, 2, 3)).toBe(33);

      // 5 / 2: base = 2, remainder = 1
      expect(computeScheduleInstallment(5, 0, 2)).toBe(3);
      expect(computeScheduleInstallment(5, 1, 2)).toBe(2);
    });

    it("throws an error when totalAmountCents is zero or negative", () => {
      expect(() => computeScheduleInstallment(0, 0, 3)).toThrowError(
        "Total amount and installments must be positive"
      );
      expect(() => computeScheduleInstallment(-100, 0, 3)).toThrowError(
        "Total amount and installments must be positive"
      );
    });

    it("throws an error when totalInstallments is zero or negative", () => {
      expect(() => computeScheduleInstallment(100, 0, 0)).toThrowError(
        "Total amount and installments must be positive"
      );
      expect(() => computeScheduleInstallment(100, 0, -2)).toThrowError(
        "Total amount and installments must be positive"
      );
    });

    it("throws an error when installmentIndex is out of bounds", () => {
      expect(() => computeScheduleInstallment(100, -1, 4)).toThrowError(
        "Installment index out of bounds"
      );
      expect(() => computeScheduleInstallment(100, 4, 4)).toThrowError(
        "Installment index out of bounds"
      );
      expect(() => computeScheduleInstallment(100, 5, 4)).toThrowError(
        "Installment index out of bounds"
      );
    });
  });

  describe("validateScheduleFrequency", () => {
    it("returns true for valid schedule frequencies", () => {
      expect(validateScheduleFrequency("weekly")).toBe(true);
      expect(validateScheduleFrequency("monthly")).toBe(true);
      expect(validateScheduleFrequency("yearly")).toBe(true);
    });

    it("throws an error for invalid schedule frequencies", () => {
      expect(() => validateScheduleFrequency("daily" as any)).toThrowError(
        "Invalid schedule frequency"
      );
      expect(() => validateScheduleFrequency("" as any)).toThrowError(
        "Invalid schedule frequency"
      );
      expect(() => validateScheduleFrequency("biweekly" as any)).toThrowError(
        "Invalid schedule frequency"
      );
    });
  });

  describe("formatScheduleInstallmentLabel", () => {
    it("formats installment labels correctly", () => {
      expect(formatScheduleInstallmentLabel(0, 4)).toBe("Installment 1 of 4");
      expect(formatScheduleInstallmentLabel(3, 4)).toBe("Installment 4 of 4");
      expect(formatScheduleInstallmentLabel(0, 1)).toBe("Installment 1 of 1");
    });

    it("throws an error when index is out of bounds or total is invalid", () => {
      expect(() => formatScheduleInstallmentLabel(-1, 4)).toThrowError(
        "Invalid installment labels"
      );
      expect(() => formatScheduleInstallmentLabel(4, 4)).toThrowError(
        "Invalid installment labels"
      );
      expect(() => formatScheduleInstallmentLabel(0, 0)).toThrowError(
        "Invalid installment labels"
      );
      expect(() => formatScheduleInstallmentLabel(0, -3)).toThrowError(
        "Invalid installment labels"
      );
      expect(() => formatScheduleInstallmentLabel(2, 2)).toThrowError(
        "Invalid installment labels"
      );
    });
  });
});
