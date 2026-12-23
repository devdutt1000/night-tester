import { describe, it, expect } from "vitest";
import {
  calculateSalesMetrics,
  calculateConversionRate,
  getTopSellingCategory,
  validateMetricsRange
} from "../src/analytics.js";
import { Order } from "../src/types.js";

describe("analytics", () => {
  describe("calculateSalesMetrics", () => {
    it("throws an error when orders is falsy", () => {
      // @ts-ignore
      expect(() => calculateSalesMetrics(null)).toThrowError("Orders array required");
      // @ts-ignore
      expect(() => calculateSalesMetrics(undefined)).toThrowError("Orders array required");
    });

    it("calculates sales metrics correctly for active and cancelled orders", () => {
      const orders: ReadonlyArray<Order> = [
        {
          id: "ord-1",
          userId: "cust-1",
          items: [],
          subtotal: { amount: 100, currency: "USD" },
          discountTotal: { amount: 0, currency: "USD" },
          taxTotal: { amount: 10, currency: "USD" },
          shippingTotal: { amount: 5, currency: "USD" },
          grandTotal: { amount: 115, currency: "USD" },
          status: "paid",
          createdAt: "2023-01-01T00:00:00Z",
          shippingAddress: { street: "123 St", city: "City", state: "ST", country: "USA" }
        },
        {
          id: "ord-2",
          userId: "cust-2",
          items: [],
          subtotal: { amount: 200, currency: "USD" },
          discountTotal: { amount: 0, currency: "USD" },
          taxTotal: { amount: 20, currency: "USD" },
          shippingTotal: { amount: 10, currency: "USD" },
          grandTotal: { amount: 230, currency: "USD" },
          status: "cancelled",
          createdAt: "2023-01-02T00:00:00Z",
          shippingAddress: { street: "123 St", city: "City", state: "ST", country: "USA" }
        },
        {
          id: "ord-3",
          userId: "cust-3",
          items: [],
          subtotal: { amount: 50, currency: "USD" },
          discountTotal: { amount: 0, currency: "USD" },
          taxTotal: { amount: 5, currency: "USD" },
          shippingTotal: { amount: 5, currency: "USD" },
          grandTotal: { amount: 60, currency: "USD" },
          status: "pending",
          createdAt: "2023-01-03T00:00:00Z",
          shippingAddress: { street: "123 St", city: "City", state: "ST", country: "USA" }
        }
      ];

      const metrics = calculateSalesMetrics(orders);
      expect(metrics.totalOrders).toBe(3);
      expect(metrics.totalRevenue).toBe(175); // 115 + 60
      expect(metrics.averageOrderValue).toBe(87.5); // 175 / 2 active orders
    });

    it("handles zero active orders correctly (average order value is 0)", () => {
      const orders: ReadonlyArray<Order> = [
        {
          id: "ord-1",
          userId: "cust-1",
          items: [],
          subtotal: { amount: 100, currency: "USD" },
          discountTotal: { amount: 0, currency: "USD" },
          taxTotal: { amount: 10, currency: "USD" },
          shippingTotal: { amount: 5, currency: "USD" },
          grandTotal: { amount: 115, currency: "USD" },
          status: "cancelled",
          createdAt: "2023-01-01T00:00:00Z",
          shippingAddress: { street: "123 St", city: "City", state: "ST", country: "USA" }
        }
      ];

      const metrics = calculateSalesMetrics(orders);
      expect(metrics.totalOrders).toBe(1);
      expect(metrics.totalRevenue).toBe(0);
      expect(metrics.averageOrderValue).toBe(0);
    });

    it("handles empty orders array", () => {
      const metrics = calculateSalesMetrics([]);
      expect(metrics.totalOrders).toBe(0);
      expect(metrics.totalRevenue).toBe(0);
      expect(metrics.averageOrderValue).toBe(0);
    });
  });

  describe("calculateConversionRate", () => {
    it("throws an error when visitors or purchasers are negative", () => {
      expect(() => calculateConversionRate(-1, 10)).toThrowError("Counts cannot be negative");
      expect(() => calculateConversionRate(100, -5)).toThrowError("Counts cannot be negative");
      expect(() => calculateConversionRate(-10, -5)).toThrowError("Counts cannot be negative");
    });

    it("returns 0 when visitors is 0", () => {
      expect(calculateConversionRate(0, 0)).toBe(0);
      expect(calculateConversionRate(0, 5)).toBe(0);
    });

    it("calculates conversion rate correctly and rounds to 2 decimal places", () => {
      expect(calculateConversionRate(200, 50)).toBe(25);
      expect(calculateConversionRate(300, 33)).toBe(11); // (33/300)*100 = 11
      expect(calculateConversionRate(3, 1)).toBe(33.33); // (1/3)*100 = 33.333... -> 33.33
    });
  });

  describe("getTopSellingCategory", () => {
    it("returns 'None' when categories is falsy or empty", () => {
      // @ts-ignore
      expect(getTopSellingCategory(null)).toBe("None");
      // @ts-ignore
      expect(getTopSellingCategory(undefined)).toBe("None");
      expect(getTopSellingCategory([])).toBe("None");
    });

    it("returns the top selling category correctly", () => {
      const categories = [
        { category: "Books", count: 10 },
        { category: "Electronics", count: 45 },
        { category: "Clothing", count: 25 }
      ];
      expect(getTopSellingCategory(categories)).toBe("Electronics");
    });

    it("returns the first category when counts are equal", () => {
      const categories = [
        { category: "Books", count: 30 },
        { category: "Electronics", count: 30 },
        { category: "Clothing", count: 10 }
      ];
      expect(getTopSellingCategory(categories)).toBe("Books");
    });
  });

  describe("validateMetricsRange", () => {
    it("returns false if startDate or endDate are empty or falsy", () => {
      // @ts-ignore
      expect(validateMetricsRange("", "2023-01-01")).toBe(false);
      // @ts-ignore
      expect(validateMetricsRange("2023-01-01", "")).toBe(false);
      // @ts-ignore
      expect(validateMetricsRange(null, "2023-01-01")).toBe(false);
      // @ts-ignore
      expect(validateMetricsRange("2023-01-01", undefined)).toBe(false);
    });

    it("returns true when startDate is before or equal to endDate", () => {
      expect(validateMetricsRange("2023-01-01", "2023-01-31")).toBe(true);
      expect(validateMetricsRange("2023-01-01", "2023-01-01")).toBe(true);
    });

    it("returns false when startDate is after endDate", () => {
      expect(validateMetricsRange("2023-02-01", "2023-01-01")).toBe(false);
    });
  });
});
