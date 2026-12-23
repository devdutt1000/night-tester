import { describe, it, expect } from "vitest";
import {
  validateAisleClearance,
  calculateForkliftRequirement,
  validateAisleTrafficLimit,
} from "../src/warehouse-aisle-safety.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "sku-1",
    quantity: 1,
    weightKg: 10,
    volumeCubicMeters: 0.1,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateAisleClearance", () => {
  it("throws when the item is missing", () => {
    expect(() => validateAisleClearance(null as unknown as WarehouseItem, 3)).toThrow("Item required");
  });

  it("throws when the item is missing even if the aisle width is invalid", () => {
    expect(() => validateAisleClearance(undefined as unknown as WarehouseItem, 0)).toThrow("Item required");
  });

  it("throws when the aisle width is zero", () => {
    expect(() => validateAisleClearance(makeItem(), 0)).toThrow("Aisle width must be positive");
  });

  it("throws when the aisle width is negative", () => {
    expect(() => validateAisleClearance(makeItem(), -1)).toThrow("Aisle width must be positive");
  });

  it("returns false for a heavy item in an aisle narrower than 2.5m", () => {
    expect(validateAisleClearance(makeItem({ weightKg: 250 }), 2.4)).toBe(false);
  });

  it("returns true for a heavy item in an aisle exactly 2.5m wide", () => {
    expect(validateAisleClearance(makeItem({ weightKg: 250 }), 2.5)).toBe(true);
  });

  it("returns true for a heavy item in a wide aisle", () => {
    expect(validateAisleClearance(makeItem({ weightKg: 250 }), 3)).toBe(true);
  });

  it("returns true when the weight is exactly 200kg, not heavy, in a narrow aisle", () => {
    expect(validateAisleClearance(makeItem({ weightKg: 200 }), 2)).toBe(true);
  });

  it("returns true for a light item in a narrow aisle", () => {
    expect(validateAisleClearance(makeItem({ weightKg: 50 }), 1)).toBe(true);
  });
});

describe("calculateForkliftRequirement", () => {
  it("throws when the item is missing", () => {
    expect(() => calculateForkliftRequirement(null as unknown as WarehouseItem)).toThrow("Item required");
  });

  it("returns true when weight exceeds 25kg", () => {
    expect(calculateForkliftRequirement(makeItem({ weightKg: 26, volumeCubicMeters: 0.1 }))).toBe(true);
  });

  it("returns false when weight is exactly 25kg and volume is small", () => {
    expect(calculateForkliftRequirement(makeItem({ weightKg: 25, volumeCubicMeters: 0.1 }))).toBe(false);
  });

  it("returns true when volume exceeds 0.5 cubic meters even if weight is light", () => {
    expect(calculateForkliftRequirement(makeItem({ weightKg: 5, volumeCubicMeters: 0.6 }))).toBe(true);
  });

  it("returns false when volume is exactly 0.5 cubic meters and weight is light", () => {
    expect(calculateForkliftRequirement(makeItem({ weightKg: 5, volumeCubicMeters: 0.5 }))).toBe(false);
  });

  it("returns true when both weight and volume exceed their limits", () => {
    expect(calculateForkliftRequirement(makeItem({ weightKg: 100, volumeCubicMeters: 2 }))).toBe(true);
  });

  it("returns false for a light, small item", () => {
    expect(calculateForkliftRequirement(makeItem({ weightKg: 1, volumeCubicMeters: 0.01 }))).toBe(false);
  });
});

describe("validateAisleTrafficLimit", () => {
  it("throws when the current pallet count is negative", () => {
    expect(() => validateAisleTrafficLimit(-1, 5)).toThrow("Pallet counts cannot be negative");
  });

  it("throws when the maximum pallet count is negative", () => {
    expect(() => validateAisleTrafficLimit(2, -1)).toThrow("Pallet counts cannot be negative");
  });

  it("throws when both pallet counts are negative", () => {
    expect(() => validateAisleTrafficLimit(-2, -3)).toThrow("Pallet counts cannot be negative");
  });

  it("returns true when current count is below the maximum", () => {
    expect(validateAisleTrafficLimit(2, 5)).toBe(true);
  });

  it("returns false when current count equals the maximum", () => {
    expect(validateAisleTrafficLimit(5, 5)).toBe(false);
  });

  it("returns false when current count exceeds the maximum", () => {
    expect(validateAisleTrafficLimit(6, 5)).toBe(false);
  });

  it("returns true for an empty aisle when the maximum is above zero", () => {
    expect(validateAisleTrafficLimit(0, 1)).toBe(true);
  });

  it("returns false when the maximum is zero and the aisle is empty", () => {
    expect(validateAisleTrafficLimit(0, 0)).toBe(false);
  });
});
