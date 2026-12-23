import { describe, it, expect } from "vitest";
import {
  upgradeSubscription,
  downgradeSubscription,
  validatePlanTransition
} from "../src/billing-upgrades-plan.js";
import { Subscription, BillingPlan } from "../src/billing-types.js";

describe("billing-upgrades-plan", () => {
  const activeSubscription: Subscription = {
    id: "sub-123",
    customerId: "cust-456",
    planId: "plan-basic",
    status: "active",
    currentPeriodStart: 1000,
    currentPeriodEnd: 2000
  };

  const canceledSubscription: Subscription = {
    ...activeSubscription,
    status: "canceled"
  };

  const basicPlan: BillingPlan = {
    id: "plan-basic",
    name: "Basic Plan",
    priceCents: 1000,
    interval: "monthly"
  };

  const proPlan: BillingPlan = {
    id: "plan-pro",
    name: "Pro Plan",
    priceCents: 2000,
    interval: "monthly"
  };

  describe("upgradeSubscription", () => {
    it("upgrades an active subscription to a new plan successfully", () => {
      const timestamp = 1500;
      const updated = upgradeSubscription(activeSubscription, proPlan, timestamp);
      expect(updated).toEqual({
        ...activeSubscription,
        planId: "plan-pro",
        currentPeriodStart: 1500
      });
    });

    it("throws an error when upgrading a canceled subscription", () => {
      expect(() => upgradeSubscription(canceledSubscription, proPlan, 1500)).toThrowError(
        "Cannot upgrade a canceled subscription"
      );
    });

    it("throws an error when new plan id is missing/empty", () => {
      const invalidPlan: BillingPlan = {
        id: "",
        name: "Invalid Plan",
        priceCents: 2000,
        interval: "monthly"
      };
      expect(() => upgradeSubscription(activeSubscription, invalidPlan, 1500)).toThrowError(
        "New plan ID is required"
      );
    });
  });

  describe("downgradeSubscription", () => {
    it("schedules a downgrade for an active subscription successfully", () => {
      const effectiveAt = 2500;
      const result = downgradeSubscription(activeSubscription, basicPlan, effectiveAt);
      expect(result).toEqual({
        subscription: {
          ...activeSubscription
        },
        scheduledFor: 2500
      });
    });

    it("throws an error when downgrading a canceled subscription", () => {
      expect(() => downgradeSubscription(canceledSubscription, basicPlan, 2500)).toThrowError(
        "Cannot downgrade a canceled subscription"
      );
    });
  });

  describe("validatePlanTransition", () => {
    it("returns true when current plan and target plan are different", () => {
      expect(validatePlanTransition(basicPlan, proPlan)).toBe(true);
    });

    it("throws an error when current plan and target plan are the same", () => {
      expect(() => validatePlanTransition(basicPlan, basicPlan)).toThrowError(
        "Current plan and target plan cannot be the same"
      );
    });
  });
});
