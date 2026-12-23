import { describe, it, expect } from "vitest";
import {
  cancelSubscriptionAtPeriodEnd,
  immediateCancellationRefund,
  validateCancellationReason
} from "../src/billing-cancellation-flow.js";
import { Subscription } from "../src/billing-types.js";

describe("billing-cancellation-flow", () => {
  const sampleSubscription: Subscription = {
    id: "sub_123",
    customerId: "cust_456",
    planId: "plan_monthly",
    status: "active",
    currentPeriodStart: 1000000,
    currentPeriodEnd: 2000000
  };

  describe("cancelSubscriptionAtPeriodEnd", () => {
    it("successfully cancels an active subscription at period end", () => {
      const result = cancelSubscriptionAtPeriodEnd(sampleSubscription);
      expect(result).toEqual({
        ...sampleSubscription,
        status: "canceled"
      });
      expect(result.status).toBe("canceled");
    });

    it("throws an error if subscription is already canceled", () => {
      const canceledSubscription: Subscription = {
        ...sampleSubscription,
        status: "canceled"
      };
      expect(() => cancelSubscriptionAtPeriodEnd(canceledSubscription)).toThrowError(
        "Subscription is already canceled"
      );
    });

    it("handles other subscription statuses correctly (e.g. trialing, past_due)", () => {
      const trialingSub: Subscription = {
        ...sampleSubscription,
        status: "trialing"
      };
      const result = cancelSubscriptionAtPeriodEnd(trialingSub);
      expect(result.status).toBe("canceled");

      const pastDueSub: Subscription = {
        ...sampleSubscription,
        status: "past_due"
      };
      const resultPastDue = cancelSubscriptionAtPeriodEnd(pastDueSub);
      expect(resultPastDue.status).toBe("canceled");
    });
  });

  describe("immediateCancellationRefund", () => {
    it("successfully calculates immediate cancellation refund", () => {
      const result = immediateCancellationRefund(sampleSubscription, 5000);
      expect(result).toEqual({
        status: "canceled",
        refundCents: 5000
      });
    });

    it("handles zero or negative refund amounts", () => {
      const resultZero = immediateCancellationRefund(sampleSubscription, 0);
      expect(resultZero).toEqual({
        status: "canceled",
        refundCents: 0
      });

      const resultNeg = immediateCancellationRefund(sampleSubscription, -100);
      expect(resultNeg).toEqual({
        status: "canceled",
        refundCents: -100
      });
    });

    it("throws an error if subscription is already canceled", () => {
      const canceledSubscription: Subscription = {
        ...sampleSubscription,
        status: "canceled"
      };
      expect(() => immediateCancellationRefund(canceledSubscription, 5000)).toThrowError(
        "Already canceled"
      );
    });
  });

  describe("validateCancellationReason", () => {
    it("returns true for a valid non-empty cancellation reason", () => {
      expect(validateCancellationReason("Too expensive")).toBe(true);
      expect(validateCancellationReason("No longer needed")).toBe(true);
    });

    it("throws an error if reason is empty string", () => {
      expect(() => validateCancellationReason("")).toThrowError(
        "Cancellation reason cannot be empty"
      );
    });

    it("throws an error if reason is whitespace-only", () => {
      expect(() => validateCancellationReason("   ")).toThrowError(
        "Cancellation reason cannot be empty"
      );
      expect(() => validateCancellationReason("\t\n")).toThrowError(
        "Cancellation reason cannot be empty"
      );
    });
  });
});
