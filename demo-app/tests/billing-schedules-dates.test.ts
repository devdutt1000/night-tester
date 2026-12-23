import { describe, it, expect } from "vitest";
import {
  generateScheduleDates,
  validateScheduleAnchor,
  alignTimestampToAnchor
} from "../src/billing-schedules-dates.js";

describe("billing-schedules-dates", () => {
  describe("generateScheduleDates", () => {
    it("generates correct schedule dates for monthly interval", () => {
      const startTimestamp = 1000000;
      const dates = generateScheduleDates(startTimestamp, 3, "month");
      // SECONDS_PER_DAY = 86400, stepDays = 30 -> 30 * 86400 = 2592000
      expect(dates).toEqual([
        1000000,
        1000000 + 2592000,
        1000000 + 2592000 * 2
      ]);
    });

    it("generates correct schedule dates for yearly interval", () => {
      const startTimestamp = 1000000;
      const dates = generateScheduleDates(startTimestamp, 2, "year");
      // SECONDS_PER_DAY = 86400, stepDays = 365 -> 365 * 86400 = 31536000
      expect(dates).toEqual([
        1000000,
        1000000 + 31536000
      ]);
    });

    it("generates a single schedule date when intervalCount is 1", () => {
      const dates = generateScheduleDates(1500000, 1, "month");
      expect(dates).toEqual([1500000]);
    });

    it("throws an error when startTimestamp is zero or negative", () => {
      expect(() => generateScheduleDates(0, 3, "month")).toThrowError(
        "Start timestamp must be positive"
      );
      expect(() => generateScheduleDates(-100, 3, "month")).toThrowError(
        "Start timestamp must be positive"
      );
    });

    it("throws an error when intervalCount is zero or negative", () => {
      expect(() => generateScheduleDates(1000000, 0, "month")).toThrowError(
        "Invalid interval count"
      );
      expect(() => generateScheduleDates(1000000, -1, "month")).toThrowError(
        "Invalid interval count"
      );
    });

    it("throws an error when intervalCount exceeds 60", () => {
      expect(() => generateScheduleDates(1000000, 61, "month")).toThrowError(
        "Invalid interval count"
      );
    });
  });

  describe("validateScheduleAnchor", () => {
    it("returns true for valid anchor days between 1 and 31", () => {
      expect(validateScheduleAnchor(1)).toBe(true);
      expect(validateScheduleAnchor(15)).toBe(true);
      expect(validateScheduleAnchor(31)).toBe(true);
    });

    it("throws an error when anchorDay is less than 1", () => {
      expect(() => validateScheduleAnchor(0)).toThrowError(
        "Anchor day must be between 1 and 31"
      );
      expect(() => validateScheduleAnchor(-5)).toThrowError(
        "Anchor day must be between 1 and 31"
      );
    });

    it("throws an error when anchorDay is greater than 31", () => {
      expect(() => validateScheduleAnchor(32)).toThrowError(
        "Anchor day must be between 1 and 31"
      );
    });
  });

  describe("alignTimestampToAnchor", () => {
    it("aligns timestamp to anchor day correctly", () => {
      // SECONDS_PER_DAY = 86400
      // timestamp = 172800 (2 days since epoch)
      // daysSinceEpoch = 2, remainder = 2 % 30 = 2
      // anchorDay = 10 -> targetOffset = 9
      // adjustmentDays = 9 - 2 = 7
      // expected = 172800 + 7 * 86400
      const aligned = alignTimestampToAnchor(172800, 10);
      const SECONDS_PER_DAY = 86400;
      expect(aligned).toBe(172800 + 7 * SECONDS_PER_DAY);
    });

    it("validates anchor day when aligning timestamp", () => {
      expect(() => alignTimestampToAnchor(172800, 0)).toThrowError(
        "Anchor day must be between 1 and 31"
      );
    });

    it("throws an error when timestamp is zero or negative", () => {
      expect(() => alignTimestampToAnchor(0, 15)).toThrowError(
        "Timestamp must be positive"
      );
      expect(() => alignTimestampToAnchor(-100, 15)).toThrowError(
        "Timestamp must be positive"
      );
    });
  });
});
