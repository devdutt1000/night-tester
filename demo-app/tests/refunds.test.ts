import { describe, it, expect } from "vitest";
import {
  calculateRefundAmount,
  validateRefundEligibility,
  computeRestockingFee,
  generateRefundReceiptText
} from "../src/refunds.js";
import type { Money, Order, OrderLineItem } from "../src/types.js";

const usd = (amount: number): Money => ({ currency: "USD", amount });

const line = (productId: string, amount: number): OrderLineItem => ({
  productId,
  sku: `SKU-${productId}`,
  name: `Item ${productId}`,
  unitPrice: usd(amount),
  quantity: 1,
  total: usd(amount)
});

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: "order-1",
  userId: "user-1",
  items: [line("a", 10), line("b", 20.5), line("c", 3.25)],
  subtotal: usd(33.75),
  discountTotal: usd(0),
  taxTotal: usd(0),
  shippingTotal: usd(0),
  grandTotal: usd(33.75),
  status: "delivered",
  createdAt: "2026-01-01T00:00:00Z",
  shippingAddress: {
    street: "1 Main St",
    city: "Springfield",
    state: "IL",
    country: "US"
  },
  ...overrides
});

describe("refunds", () => {
  describe("calculateRefundAmount", () => {
    it("sums the selected line item totals and uses the grand total currency", () => {
      const result = calculateRefundAmount(makeOrder(), [0, 1]);
      expect(result).toEqual({ currency: "USD", amount: 30.5 });
    });

    it("refunds a single item", () => {
      expect(calculateRefundAmount(makeOrder(), [2])).toEqual({
        currency: "USD",
        amount: 3.25
      });
    });

    it("accepts the same index more than once and adds it each time", () => {
      expect(calculateRefundAmount(makeOrder(), [0, 0]).amount).toBe(20);
    });

    it("rounds the total to two decimal places", () => {
      const order = makeOrder({
        items: [line("a", 0.1), line("b", 0.2)],
        grandTotal: usd(0.3)
      });
      expect(calculateRefundAmount(order, [0, 1]).amount).toBe(0.3);
    });

    it("uses the currency of the grand total", () => {
      const order = makeOrder({ grandTotal: { currency: "EUR", amount: 33.75 } });
      expect(calculateRefundAmount(order, [0]).currency).toBe("EUR");
    });

    it("throws 'Invalid order' when the order is missing", () => {
      expect(() =>
        calculateRefundAmount(null as unknown as Order, [0])
      ).toThrow("Invalid order");
    });

    it("throws 'Invalid order' when the order has no items", () => {
      const order = { ...makeOrder(), items: undefined } as unknown as Order;
      expect(() => calculateRefundAmount(order, [0])).toThrow("Invalid order");
    });

    it("throws when no indices are given", () => {
      expect(() => calculateRefundAmount(makeOrder(), [])).toThrow(
        "No items selected for refund"
      );
    });

    it("throws when the indices value is missing", () => {
      expect(() =>
        calculateRefundAmount(makeOrder(), null as unknown as ReadonlyArray<number>)
      ).toThrow("No items selected for refund");
    });

    it("throws for a negative index", () => {
      expect(() => calculateRefundAmount(makeOrder(), [-1])).toThrow(
        "Item index -1 out of range"
      );
    });

    it("throws for an index equal to the item count", () => {
      expect(() => calculateRefundAmount(makeOrder(), [3])).toThrow(
        "Item index 3 out of range"
      );
    });

    it("throws for an index past the end of the items", () => {
      expect(() => calculateRefundAmount(makeOrder(), [0, 7])).toThrow(
        "Item index 7 out of range"
      );
    });
  });

  describe("validateRefundEligibility", () => {
    it("returns true for a delivered order", () => {
      expect(validateRefundEligibility(makeOrder({ status: "delivered" }))).toBe(true);
    });

    it("returns true for a shipped order", () => {
      expect(validateRefundEligibility(makeOrder({ status: "shipped" }))).toBe(true);
    });

    it.each(["pending", "paid", "cancelled"] as const)(
      "returns false for a %s order",
      (status) => {
        expect(validateRefundEligibility(makeOrder({ status }))).toBe(false);
      }
    );
  });

  describe("computeRestockingFee", () => {
    it("computes the fee as a percentage of the refund amount", () => {
      expect(computeRestockingFee(usd(100), 15)).toEqual({
        currency: "USD",
        amount: 15
      });
    });

    it("rounds the fee to two decimal places", () => {
      expect(computeRestockingFee(usd(33.33), 10).amount).toBe(3.33);
    });

    it("returns a zero fee for a zero percent", () => {
      expect(computeRestockingFee(usd(50), 0).amount).toBe(0);
    });

    it("returns the full amount for a 100 percent fee", () => {
      expect(computeRestockingFee(usd(50), 100).amount).toBe(50);
    });

    it("keeps the currency of the refund amount", () => {
      expect(
        computeRestockingFee({ currency: "GBP", amount: 80 }, 10).currency
      ).toBe("GBP");
    });

    it("throws when the percent is below 0", () => {
      expect(() => computeRestockingFee(usd(50), -0.01)).toThrow(
        "Restocking fee percent must be between 0 and 100"
      );
    });

    it("throws when the percent is above 100", () => {
      expect(() => computeRestockingFee(usd(50), 100.01)).toThrow(
        "Restocking fee percent must be between 0 and 100"
      );
    });
  });

  describe("generateRefundReceiptText", () => {
    it("formats the refund id, amount and currency", () => {
      expect(generateRefundReceiptText("R-42", usd(12.5))).toBe(
        "Refund Receipt [R-42]: Amount 12.5 USD"
      );
    });

    it("throws when the refund id is empty", () => {
      expect(() => generateRefundReceiptText("", usd(12.5))).toThrow(
        "Refund ID required"
      );
    });
  });
});
