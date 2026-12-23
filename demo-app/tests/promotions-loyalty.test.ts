import { describe, it, expect } from "vitest";
import {
  evaluateLoyaltyPointsMultiplier,
  validateLoyaltyTier,
  calculateRedemptionValue
} from "../src/promotions-loyalty.js";

describe("promotions-loyalty", () => {
  describe("evaluateLoyaltyPointsMultiplier", () => {
    const multipliers: Record<string, number> = { gold: 2, platinum: 3 };

    it("applies the multiplier mapped to the tier", () => {
      expect(evaluateLoyaltyPointsMultiplier("gold", 100, multipliers)).toBe(200);
      expect(evaluateLoyaltyPointsMultiplier("platinum", 100, multipliers)).toBe(300);
    });

    it("falls back to a 1.0 multiplier for an unknown tier", () => {
      expect(evaluateLoyaltyPointsMultiplier("silver", 100, multipliers)).toBe(100);
    });

    it("treats a zero multiplier in the map as missing and uses 1.0", () => {
      expect(evaluateLoyaltyPointsMultiplier("gold", 50, { gold: 0 })).toBe(50);
    });

    it("matches tier names case-sensitively", () => {
      expect(evaluateLoyaltyPointsMultiplier("Gold", 100, multipliers)).toBe(100);
    });

    it("rounds the result to the nearest integer", () => {
      // 3 * 1.5 = 4.5 -> 5
      expect(evaluateLoyaltyPointsMultiplier("half", 3, { half: 1.5 })).toBe(5);
      // 3 * 1.2 = 3.6 -> 4
      expect(evaluateLoyaltyPointsMultiplier("twenty", 3, { twenty: 1.2 })).toBe(4);
    });

    it("returns 0 for zero base points", () => {
      expect(evaluateLoyaltyPointsMultiplier("gold", 0, multipliers)).toBe(0);
    });

    it("throws when tier is empty", () => {
      expect(() => evaluateLoyaltyPointsMultiplier("", 100, multipliers)).toThrow(
        "Invalid loyalty parameters"
      );
    });

    it("throws when basePoints is negative", () => {
      expect(() => evaluateLoyaltyPointsMultiplier("gold", -1, multipliers)).toThrow(
        "Invalid loyalty parameters"
      );
    });

    it("throws when multiplierMap is missing", () => {
      expect(() =>
        evaluateLoyaltyPointsMultiplier("gold", 100, null as unknown as Record<string, number>)
      ).toThrow("Invalid loyalty parameters");
    });
  });

  describe("validateLoyaltyTier", () => {
    const allowed = ["bronze", "silver", "gold"];

    it("returns true for an allowed tier", () => {
      expect(validateLoyaltyTier("gold", allowed)).toBe(true);
    });

    it("returns false for a tier that is not allowed", () => {
      expect(validateLoyaltyTier("platinum", allowed)).toBe(false);
    });

    it("trims and lowercases the tier before checking", () => {
      expect(validateLoyaltyTier("  GOLD  ", allowed)).toBe(true);
    });

    it("returns false when the allowed list is empty", () => {
      expect(validateLoyaltyTier("gold", [])).toBe(false);
    });

    it("compares the allowed list as given, without normalizing it", () => {
      expect(validateLoyaltyTier("gold", ["Gold"])).toBe(false);
    });

    it("returns false for a whitespace-only tier", () => {
      expect(validateLoyaltyTier("   ", allowed)).toBe(false);
    });

    it("throws when tier is empty", () => {
      expect(() => validateLoyaltyTier("", allowed)).toThrow("Tier and allowedTiers required");
    });

    it("throws when allowedTiers is missing", () => {
      expect(() => validateLoyaltyTier("gold", null as unknown as string[])).toThrow(
        "Tier and allowedTiers required"
      );
    });
  });

  describe("calculateRedemptionValue", () => {
    it("multiplies points by the redemption rate", () => {
      expect(calculateRedemptionValue(100, 0.01)).toBeCloseTo(1);
      expect(calculateRedemptionValue(250, 0.02)).toBeCloseTo(5);
    });

    it("does not round the result", () => {
      expect(calculateRedemptionValue(3, 0.333)).toBeCloseTo(0.999);
    });

    it("returns 0 for zero points", () => {
      expect(calculateRedemptionValue(0, 0.5)).toBe(0);
    });

    it("throws when points is negative", () => {
      expect(() => calculateRedemptionValue(-1, 0.01)).toThrow(
        "Invalid points or redemption rate"
      );
    });

    it("throws when the redemption rate is zero", () => {
      expect(() => calculateRedemptionValue(100, 0)).toThrow("Invalid points or redemption rate");
    });

    it("throws when the redemption rate is negative", () => {
      expect(() => calculateRedemptionValue(100, -0.01)).toThrow(
        "Invalid points or redemption rate"
      );
    });
  });
});
