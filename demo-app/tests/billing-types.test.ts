import { describe, it, expect } from "vitest";
import {
  BillingPlan,
  Subscription,
  Invoice,
  UsageRecord,
  DunningState
} from "../src/billing-types.js";

describe("billing-types", () => {
  it("allows creating valid BillingPlan objects", () => {
    const plan: BillingPlan = {
      id: "plan_1",
      name: "Pro Plan",
      priceCents: 2000,
      interval: "monthly"
    };
    expect(plan.id).toBe("plan_1");
    expect(plan.name).toBe("Pro Plan");
    expect(plan.priceCents).toBe(2000);
    expect(plan.interval).toBe("monthly");

    const yearlyPlan: BillingPlan = {
      id: "plan_2",
      name: "Enterprise Plan",
      priceCents: 20000,
      interval: "yearly"
    };
    expect(yearlyPlan.interval).toBe("yearly");
  });

  it("allows creating valid Subscription objects", () => {
    const subscription: Subscription = {
      id: "sub_1",
      customerId: "cust_1",
      planId: "plan_1",
      status: "active",
      currentPeriodStart: 1000000,
      currentPeriodEnd: 2000000
    };
    expect(subscription.id).toBe("sub_1");
    expect(subscription.customerId).toBe("cust_1");
    expect(subscription.planId).toBe("plan_1");
    expect(subscription.status).toBe("active");
    expect(subscription.currentPeriodStart).toBe(1000000);
    expect(subscription.currentPeriodEnd).toBe(2000000);

    const statuses: Subscription["status"][] = ["active", "canceled", "past_due", "trialing"];
    statuses.forEach(status => {
      const sub: Subscription = {
        ...subscription,
        status
      };
      expect(sub.status).toBe(status);
    });
  });

  it("allows creating valid Invoice objects", () => {
    const invoice: Invoice = {
      id: "inv_1",
      subscriptionId: "sub_1",
      amountDueCents: 2000,
      amountPaidCents: 2000,
      status: "paid",
      dueDate: 1500000
    };
    expect(invoice.id).toBe("inv_1");
    expect(invoice.subscriptionId).toBe("sub_1");
    expect(invoice.amountDueCents).toBe(2000);
    expect(invoice.amountPaidCents).toBe(2000);
    expect(invoice.status).toBe("paid");
    expect(invoice.dueDate).toBe(1500000);

    const statuses: Invoice["status"][] = ["draft", "open", "paid", "void", "uncollectible"];
    statuses.forEach(status => {
      const inv: Invoice = {
        ...invoice,
        status
      };
      expect(inv.status).toBe(status);
    });
  });

  it("allows creating valid UsageRecord objects", () => {
    const usage: UsageRecord = {
      id: "usage_1",
      subscriptionId: "sub_1",
      metric: "api_calls",
      quantity: 150,
      timestamp: 123456789
    };
    expect(usage.id).toBe("usage_1");
    expect(usage.subscriptionId).toBe("sub_1");
    expect(usage.metric).toBe("api_calls");
    expect(usage.quantity).toBe(150);
    expect(usage.timestamp).toBe(123456789);
  });

  it("allows creating valid DunningState objects", () => {
    const dunning: DunningState = {
      subscriptionId: "sub_1",
      failedAttempts: 2,
      nextRetryTimestamp: 987654321,
      status: "retrying"
    };
    expect(dunning.subscriptionId).toBe("sub_1");
    expect(dunning.failedAttempts).toBe(2);
    expect(dunning.nextRetryTimestamp).toBe(987654321);
    expect(dunning.status).toBe("retrying");

    const statuses: DunningState["status"][] = ["retrying", "suspended", "recovered"];
    statuses.forEach(status => {
      const state: DunningState = {
        ...dunning,
        status
      };
      expect(state.status).toBe(status);
    });
  });
});
