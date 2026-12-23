import { describe, it, expect } from "vitest";
import {
  previewScheduleItems,
  mergeSchedules,
  formatScheduleSummary
} from "../src/billing-schedules-preview.js";

describe("billing-schedules-preview", () => {
  describe("previewScheduleItems", () => {
    it("previews schedule items correctly with valid inputs", () => {
      const result = previewScheduleItems("Standard Plan", 100, [1, 2, 3]);
      expect(result).toEqual([
        { itemIndex: 0, lineTotalCents: 100 },
        { itemIndex: 1, lineTotalCents: 200 },
        { itemIndex: 2, lineTotalCents: 300 }
      ]);
    });

    it("handles zero unit price correctly", () => {
      const result = previewScheduleItems("Free Tier", 0, [5, 10]);
      expect(result).toEqual([
        { itemIndex: 0, lineTotalCents: 0 },
        { itemIndex: 1, lineTotalCents: 0 }
      ]);
    });

    it("handles zero quantity correctly", () => {
      const result = previewScheduleItems("Zero Qty", 50, [0]);
      expect(result).toEqual([
        { itemIndex: 0, lineTotalCents: 0 }
      ]);
    });

    it("throws an error when description is empty", () => {
      expect(() => previewScheduleItems("", 100, [1, 2])).toThrowError(
        "Description is required"
      );
    });

    it("throws an error when unitPriceCents is negative", () => {
      expect(() => previewScheduleItems("Test", -10, [1, 2])).toThrowError(
        "Unit price cannot be negative"
      );
    });

    it("throws an error when quantities list is empty", () => {
      expect(() => previewScheduleItems("Test", 100, [])).toThrowError(
        "Quantities list cannot be empty"
      );
    });

    it("throws an error when any quantity is negative", () => {
      expect(() => previewScheduleItems("Test", 100, [1, -1, 2])).toThrowError(
        "Quantity cannot be negative"
      );
    });
  });

  describe("mergeSchedules", () => {
    it("merges two schedules of the same length correctly", () => {
      expect(mergeSchedules([100, 200, 300], [50, 150, 250])).toEqual([150, 350, 550]);
    });

    it("merges empty schedules correctly", () => {
      expect(mergeSchedules([], [])).toEqual([]);
    });

    it("throws an error when schedule lengths differ", () => {
      expect(() => mergeSchedules([100, 200], [50])).toThrowError(
        "Schedules must have the same length to merge"
      );
    });
  });

  describe("formatScheduleSummary", () => {
    it("formats schedule summary correctly for positive amounts and installments", () => {
      expect(formatScheduleSummary(3, 1500)).toBe("3 scheduled payments totaling $15.00");
      expect(formatScheduleSummary(1, 99)).toBe("1 scheduled payments totaling $0.99");
      expect(formatScheduleSummary(12, 123456)).toBe("12 scheduled payments totaling $1234.56");
    });

    it("formats schedule summary correctly when totalCents is zero", () => {
      expect(formatScheduleSummary(4, 0)).toBe("4 scheduled payments totaling $0.00");
    });

    it("throws an error when installments is zero or negative", () => {
      expect(() => formatScheduleSummary(0, 1000)).toThrowError(
        "Invalid schedule summary parameters"
      );
      expect(() => formatScheduleSummary(-1, 1000)).toThrowError(
        "Invalid schedule summary parameters"
      );
    });

    it("throws an error when totalCents is negative", () => {
      expect(() => formatScheduleSummary(3, -100)).toThrowError(
        "Invalid schedule summary parameters"
      );
    });
  });
});
