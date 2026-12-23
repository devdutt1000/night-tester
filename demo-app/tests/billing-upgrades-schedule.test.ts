import { describe, it, expect } from "vitest";
import {
  scheduleSubscriptionChange,
  cancelScheduledChange,
  formatUpgradeNotice
} from "../src/billing-upgrades-schedule.js";
import { Subscription } from "../src/billing-types.js";

describe("billing-upgrades-schedule", () => {
  const subscription: Subscription = {
    id: "sub-123",
    customerId: "cust-456",
    planId: "plan-basic",
    status: "active",
    currentPeriodStart: 1000,
    currentPeriodEnd: 2000
  };

  describe("scheduleSubscriptionChange", () => {
    it("successfully schedules a subscription change with valid inputs", () => {
      const newPlanId = "plan-pro";
      const effectiveDate = 1500;
      const result = scheduleSubscriptionChange(subscription, newPlanId, effectiveDate);
      expect(result).toEqual({
        subscriptionId: "sub-123",
        newPlanId: "plan-pro",
        effectiveDate: 1500
      });
    });

    it("throws an error when newPlanId is empty", () => {
      expect(() => scheduleSubscriptionChange(subscription, "", 1500)).toThrowError(
        "New plan ID required"
      );
    });

    it("throws an error when effectiveDate is zero", () => {
      expect(() => scheduleSubscriptionChange(subscription, "plan-pro", 0)).toThrowError(
        "Effective date must be positive"
      );
    });

    it("throws an error when effectiveDate is negative", () => {
      expect(() => scheduleSubscriptionChange(subscription, "plan-pro", -100)).toThrowError(
        "Effective date must be positive"
      );
    });
  });

  describe("cancelScheduledChange", () => {
    it("successfully cancels a scheduled change with a valid subscriptionId", () => {
      const record = { subscriptionId: "sub-123", newPlanId: "plan-pro" };
      const result = cancelScheduledChange(record);
      expect(result).toBe(true);
    });

    it("throws an error when change record has empty subscriptionId", () => {
      const record = { subscriptionId: "", newPlanId: "plan-pro" };
      expect(() => cancelScheduledChange(record)).toThrowError(
        "Invalid change record"
      );
    });
  });

  describe("formatUpgradeNotice", () => {
    it("formats upgrade notice correctly when both plan names are provided", () => {
      const notice = formatUpgradeNotice("Basic", "Pro");
      expect(notice).toBe("Successfully upgraded from Basic to Pro.");
    });

    it("throws an error when oldPlanName is missing/empty", () => {
      expect(() => formatUpgradeNotice("", "Pro")).toThrowError(
        "Plan names required"
      );
    });

    it("throws an error when newPlanName is missing/empty", () => {
      expect(() => formatUpgradeNotice("Basic", "")).toThrowError(
        "Plan names required"
      );
    });
  });
});
