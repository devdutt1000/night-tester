import { describe, it, expect } from "vitest";
import {
  validateScheduleStatusTransition,
  computeRemainingScheduleInstallments,
  formatScheduleStatusMessage
} from "../src/billing-schedules-status.js";

describe("billing-schedules-status", () => {
  describe("validateScheduleStatusTransition", () => {
    it("returns true for valid transitions", () => {
      expect(validateScheduleStatusTransition("active", "paused")).toBe(true);
      expect(validateScheduleStatusTransition("paused", "active")).toBe(true);
      expect(validateScheduleStatusTransition("active", "canceled")).toBe(true);
      expect(validateScheduleStatusTransition("paused", "canceled")).toBe(true);
    });

    it("throws an error when currentStatus and targetStatus are the same", () => {
      expect(() => validateScheduleStatusTransition("active", "active")).toThrowError(
        "Current and target status cannot be the same"
      );
      expect(() => validateScheduleStatusTransition("paused", "paused")).toThrowError(
        "Current and target status cannot be the same"
      );
      expect(() => validateScheduleStatusTransition("completed", "completed")).toThrowError(
        "Current and target status cannot be the same"
      );
      expect(() => validateScheduleStatusTransition("canceled", "canceled")).toThrowError(
        "Current and target status cannot be the same"
      );
    });

    it("throws an error when currentStatus is completed or canceled", () => {
      expect(() => validateScheduleStatusTransition("completed", "active")).toThrowError(
        "Cannot transition a completed or canceled schedule"
      );
      expect(() => validateScheduleStatusTransition("completed", "paused")).toThrowError(
        "Cannot transition a completed or canceled schedule"
      );
      expect(() => validateScheduleStatusTransition("completed", "canceled")).toThrowError(
        "Cannot transition a completed or canceled schedule"
      );
      expect(() => validateScheduleStatusTransition("canceled", "active")).toThrowError(
        "Cannot transition a completed or canceled schedule"
      );
      expect(() => validateScheduleStatusTransition("canceled", "paused")).toThrowError(
        "Cannot transition a completed or canceled schedule"
      );
      expect(() => validateScheduleStatusTransition("canceled", "completed")).toThrowError(
        "Cannot transition a completed or canceled schedule"
      );
    });
  });

  describe("computeRemainingScheduleInstallments", () => {
    it("computes remaining installments correctly", () => {
      expect(computeRemainingScheduleInstallments(10, 4)).toBe(6);
      expect(computeRemainingScheduleInstallments(5, 5)).toBe(0);
      expect(computeRemainingScheduleInstallments(12, 0)).toBe(12);
    });

    it("returns 0 if completed installments exceed total installments", () => {
      expect(computeRemainingScheduleInstallments(5, 6)).toBe(0);
      expect(computeRemainingScheduleInstallments(1, 10)).toBe(0);
    });

    it("throws an error when totalInstallments is zero or negative", () => {
      expect(() => computeRemainingScheduleInstallments(0, 0)).toThrowError(
        "Invalid installment counts"
      );
      expect(() => computeRemainingScheduleInstallments(-5, 2)).toThrowError(
        "Invalid installment counts"
      );
    });

    it("throws an error when completedInstallments is negative", () => {
      expect(() => computeRemainingScheduleInstallments(10, -1)).toThrowError(
        "Invalid installment counts"
      );
    });
  });

  describe("formatScheduleStatusMessage", () => {
    it("formats status message correctly", () => {
      expect(formatScheduleStatusMessage("active")).toBe("Schedule status updated to: active");
      expect(formatScheduleStatusMessage("paused")).toBe("Schedule status updated to: paused");
      expect(formatScheduleStatusMessage("completed")).toBe("Schedule status updated to: completed");
      expect(formatScheduleStatusMessage("canceled")).toBe("Schedule status updated to: canceled");
      expect(formatScheduleStatusMessage("custom")).toBe("Schedule status updated to: custom");
    });
  });
});
