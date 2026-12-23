import { describe, it, expect } from "vitest";
import {
  calculateFeatureAddonCost,
  validateAddonCompatibility,
  formatAddonSummary
} from "../src/billing-addons-calc.js";
import { BillingPlan } from "../src/billing-types.js";

describe("billing-addons-calc", () => {
  describe("calculateFeatureAddonCost", () => {
    it("calculates total cost correctly for valid prices and quantities", () => {
      expect(calculateFeatureAddonCost([100, 250, 50], [2, 1, 4])).toBe(100 * 2 + 250 * 1 + 50 * 4);
      expect(calculateFeatureAddonCost([], [])).toBe(0);
      expect(calculateFeatureAddonCost([0, 100], [5, 0])).toBe(0);
    });

    it("throws an error when prices and quantities length mismatch", () => {
      expect(() => calculateFeatureAddonCost([100, 200], [1])).toThrowError(
        "Prices and quantities length mismatch"
      );
      expect(() => calculateFeatureAddonCost([100], [1, 2])).toThrowError(
        "Prices and quantities length mismatch"
      );
    });

    it("throws an error when prices or quantities are negative", () => {
      expect(() => calculateFeatureAddonCost([-10, 100], [1, 1])).toThrowError(
        "Prices and quantities cannot be negative"
      );
      expect(() => calculateFeatureAddonCost([10, 100], [-1, 1])).toThrowError(
        "Prices and quantities cannot be negative"
      );
    });
  });

  describe("validateAddonCompatibility", () => {
    const standardPlan: BillingPlan = {
      id: "plan-standard",
      name: "Standard Plan",
      priceCents: 1500,
      interval: "monthly"
    };

    const freePlan: BillingPlan = {
      id: "plan-free",
      name: "Free Plan",
      priceCents: 0,
      interval: "monthly"
    };

    it("returns true for compatible plans and addons", () => {
      expect(validateAddonCompatibility(standardPlan, "enterprise-addon")).toBe(true);
      expect(validateAddonCompatibility(standardPlan, "basic-addon")).toBe(true);
      expect(validateAddonCompatibility(freePlan, "basic-addon")).toBe(true);
    });

    it("throws an error when plan id or addon code is missing", () => {
      const invalidPlan: BillingPlan = {
        id: "",
        name: "Invalid",
        priceCents: 1000,
        interval: "monthly"
      };
      expect(() => validateAddonCompatibility(invalidPlan, "addon")).toThrowError(
        "Plan and addon code required"
      );
      expect(() => validateAddonCompatibility(standardPlan, "")).toThrowError(
        "Plan and addon code required"
      );
    });

    it("throws an error when enterprise addon is added to free plans", () => {
      expect(() => validateAddonCompatibility(freePlan, "enterprise-addon")).toThrowError(
        "Enterprise addon cannot be added to free plans"
      );
    });
  });

  describe("formatAddonSummary", () => {
    it("formats addon summary correctly", () => {
      expect(formatAddonSummary("analytics-addon", 2, 1499)).toBe("2x analytics-addon ($14.99)");
      expect(formatAddonSummary("storage-addon", 1, 0)).toBe("1x storage-addon ($0.00)");
      expect(formatAddonSummary("api-addon", 10, 50000)).toBe("10x api-addon ($500.00)");
    });

    it("throws an error when addonCode is missing or quantity is <= 0", () => {
      expect(() => formatAddonSummary("", 1, 100)).toThrowError(
        "Invalid addon summary parameters"
      );
      expect(() => formatAddonSummary("analytics-addon", 0, 100)).toThrowError(
        "Invalid addon summary parameters"
      );
      expect(() => formatAddonSummary("analytics-addon", -1, 100)).toThrowError(
        "Invalid addon summary parameters"
      );
    });
  });
});
