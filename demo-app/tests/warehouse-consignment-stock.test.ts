import { describe, it, expect } from "vitest";
import {
  validateConsignmentOwnership,
  calculateConsignmentPayout,
  validateConsignmentSettlementPeriod,
} from "../src/warehouse-consignment-stock.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "SKU-1",
    quantity: 10,
    weightKg: 1,
    volumeCubicMeters: 0.1,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateConsignmentOwnership", () => {
  it("throws when the item is missing", () => {
    expect(() =>
      validateConsignmentOwnership(null as unknown as WarehouseItem, "SUP-1"),
    ).toThrow("Item and supplier ID required");
  });

  it("throws when the supplier ID is empty", () => {
    expect(() => validateConsignmentOwnership(makeItem(), "")).toThrow(
      "Item and supplier ID required",
    );
  });

  it("returns false when the supplier ID lacks the SUP- prefix", () => {
    expect(validateConsignmentOwnership(makeItem(), "ACME-1")).toBe(false);
  });

  it("returns false when the prefix is lowercase", () => {
    expect(validateConsignmentOwnership(makeItem(), "sup-1")).toBe(false);
  });

  it("returns true for a valid supplier and non-negative stock", () => {
    expect(validateConsignmentOwnership(makeItem({ quantity: 5 }), "SUP-1")).toBe(true);
  });

  it("returns true when stock is exactly zero", () => {
    expect(validateConsignmentOwnership(makeItem({ quantity: 0 }), "SUP-1")).toBe(true);
  });

  it("returns false when stock is negative", () => {
    expect(validateConsignmentOwnership(makeItem({ quantity: -1 }), "SUP-1")).toBe(false);
  });
});

describe("calculateConsignmentPayout", () => {
  it("throws when the item is missing", () => {
    expect(() =>
      calculateConsignmentPayout(null as unknown as WarehouseItem, 2, 1),
    ).toThrow("Valid item, unit price and sold quantity required");
  });

  it("throws when the unit price is negative", () => {
    expect(() => calculateConsignmentPayout(makeItem(), -0.01, 1)).toThrow(
      "Valid item, unit price and sold quantity required",
    );
  });

  it("throws when the sold quantity is negative", () => {
    expect(() => calculateConsignmentPayout(makeItem(), 2, -1)).toThrow(
      "Valid item, unit price and sold quantity required",
    );
  });

  it("throws when sold quantity exceeds consignment stock", () => {
    expect(() => calculateConsignmentPayout(makeItem({ quantity: 3 }), 2, 4)).toThrow(
      "Sold quantity cannot exceed available consignment stock",
    );
  });

  it("returns the product of sold quantity and unit price", () => {
    expect(calculateConsignmentPayout(makeItem({ quantity: 10 }), 2.5, 4)).toBe(10);
  });

  it("allows selling the entire consignment stock", () => {
    expect(calculateConsignmentPayout(makeItem({ quantity: 4 }), 2.5, 4)).toBe(10);
  });

  it("returns zero when nothing is sold", () => {
    expect(calculateConsignmentPayout(makeItem(), 9.99, 0)).toBe(0);
  });

  it("returns zero when the unit price is zero", () => {
    expect(calculateConsignmentPayout(makeItem(), 0, 5)).toBe(0);
  });

  it("rounds the payout to two decimal places", () => {
    expect(calculateConsignmentPayout(makeItem({ quantity: 5 }), 1.337, 3)).toBe(4.01);
  });
});

describe("validateConsignmentSettlementPeriod", () => {
  it("throws when days active is negative", () => {
    expect(() => validateConsignmentSettlementPeriod(-1, 30)).toThrow(
      "Days cannot be negative",
    );
  });

  it("throws when max consignment days is negative", () => {
    expect(() => validateConsignmentSettlementPeriod(5, -1)).toThrow(
      "Days cannot be negative",
    );
  });

  it("returns true when days active is below the maximum", () => {
    expect(validateConsignmentSettlementPeriod(10, 30)).toBe(true);
  });

  it("returns true when days active equals the maximum", () => {
    expect(validateConsignmentSettlementPeriod(30, 30)).toBe(true);
  });

  it("returns false when days active exceeds the maximum", () => {
    expect(validateConsignmentSettlementPeriod(31, 30)).toBe(false);
  });

  it("returns true for zero days active", () => {
    expect(validateConsignmentSettlementPeriod(0, 0)).toBe(true);
  });
});
