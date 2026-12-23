import { describe, it, expect } from "vitest";
import {
  calculateUpgradeCredit,
  computeImmediateUpgradeInvoice,
  validateUpgradePrerequisites
} from "../src/billing-upgrades-credit.js";
import { BillingPlan } from "../src/billing-types.js";

describe("billing-upgrades-credit", () => {
  const samplePlan: BillingPlan = {
    id: "plan-pro",
    name: "Pro Plan",
    priceCents: 2000,
    interval: "monthly"
  };

  const newPlan: BillingPlan = {
    id: "plan-enterprise",
    name: "Enterprise Plan",
    priceCents: 5000,
    interval: "monthly"
  };

  describe("calculateUpgradeCredit", () => {
    it("calculates remaining credit correctly for valid parameters", () => {
      // Halfway through the cycle (30 days total = 2592000 seconds, elapsed 1296000)
      expect(calculateUpgradeCredit(samplePlan, 2592000, 1296000)).toBe(1000);
      // Quarter way through
      expect(calculateUpgradeCredit(samplePlan, 100, 25)).toBe(Math.round(2000 * (75 / 100)));
      // Zero elapsed seconds (full credit)
      expect(calculateUpgradeCredit(samplePlan, 100, 0)).toBe(2000);
      // All seconds elapsed (zero credit)
      expect(calculateUpgradeCredit(samplePlan, 100, 100)).toBe(0);
    });

    it("throws an error when totalSecondsInCycle <= 0", () => {
      expect(() => calculateUpgradeCredit(samplePlan, 0, 0)).toThrowError(
        "Invalid cycle timing parameters"
      );
      expect(() => calculateUpgradeCredit(samplePlan, -100, 0)).toThrowError(
        "Invalid cycle timing parameters"
      );
    });

    it("throws an error when elapsedSeconds < 0 or greater than totalSecondsInCycle", () => {
      expect(() => calculateUpgradeCredit(samplePlan, 100, -1)).toThrowError(
        "Invalid cycle timing parameters"
      );
      expect(() => calculateUpgradeCredit(samplePlan, 100, 101)).toThrowError(
        "Invalid cycle timing parameters"
      );
    });
  });

  describe("computeImmediateUpgradeInvoice", () => {
    it("computes net due correctly when credit is less than new plan price", () => {
      expect(computeImmediateUpgradeInvoice(samplePlan, newPlan, 1000)).toBe(4000);
      expect(computeImmediateUpgradeInvoice(samplePlan, newPlan, 0)).toBe(5000);
    });

    it("returns zero when credit equals or exceeds new plan price", () => {
      expect(computeImmediateUpgradeInvoice(samplePlan, newPlan, 5000)).toBe(0);
      expect(computeImmediateUpgradeInvoice(samplePlan, newPlan, 6000)).toBe(0);
    });

    it("throws an error when creditCents is negative", () => {
      expect(() => computeImmediateUpgradeInvoice(samplePlan, newPlan, -1)).toThrowError(
        "Credit cannot be negative"
      );
    });
  });

  describe("validateUpgradePrerequisites", () => {
    it("returns true when subscription status is active or trialing", () => {
      expect(validateUpgradePrerequisites("active")).toBe(true);
      expect(validateUpgradePrerequisites("trialing")).toBe(true);
    });

    it("throws an error when subscription status is not active or trialing", () => {
      expect(() => validateUpgradePrerequisites("canceled")).toThrowError(
        "Subscription must be active or trialing to upgrade"
      );
      expect(() => validateUpgradePrerequisites("past_due")).toThrowError(
        "Subscription must be active or trialing to upgrade"
      );
      expect(() => validateUpgradePrerequisites("")).toThrowError(
        "Subscription must be active or trialing to upgrade"
      );
    });
  });
});
