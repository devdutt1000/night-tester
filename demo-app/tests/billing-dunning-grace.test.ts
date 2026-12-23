import { describe, it, expect } from "vitest";
import { validateDunningGracePeriod, computeGracePeriodEnd, formatGracePeriodMessage } from "../src/billing-dunning-grace.js";

describe("billing-dunning-grace", () => {
  describe("validateDunningGracePeriod", () => {
    it("should return true for valid grace periods", () => {
      expect(validateDunningGracePeriod(0)).toBe(true);
      expect(validateDunningGracePeriod(45)).toBe(true);
      expect(validateDunningGracePeriod(90)).toBe(true);
    });

    it("should throw error for negative grace period", () => {
      expect(() => validateDunningGracePeriod(-1)).toThrow("Grace period must be between 0 and 90 days");
    });

    it("should throw error for grace period greater than 90", () => {
      expect(() => validateDunningGracePeriod(91)).toThrow("Grace period must be between 0 and 90 days");
    });
  });

  describe("computeGracePeriodEnd", () => {
    it("should compute correct end timestamp", () => {
      const startTimestamp = 1000;
      const gracePeriodDays = 10;
      const expectedEnd = startTimestamp + (10 * 86400);
      expect(computeGracePeriodEnd(startTimestamp, gracePeriodDays)).toBe(expectedEnd);
    });

    it("should throw error for non-positive start timestamp", () => {
      expect(() => computeGracePeriodEnd(0, 10)).toThrow("Start timestamp must be positive");
      expect(() => computeGracePeriodEnd(-100, 10)).toThrow("Start timestamp must be positive");
    });

    it("should throw error for invalid grace period", () => {
      expect(() => computeGracePeriodEnd(1000, -1)).toThrow("Grace period must be between 0 and 90 days");
    });
  });

  describe("formatGracePeriodMessage", () => {
    it("should format message correctly", () => {
      expect(formatGracePeriodMessage(5)).toBe("5 days remaining in dunning grace period.");
      expect(formatGracePeriodMessage(0)).toBe("0 days remaining in dunning grace period.");
    });

    it("should throw error for negative days remaining", () => {
      expect(() => formatGracePeriodMessage(-1)).toThrow("Days remaining cannot be negative");
    });
  });
});
