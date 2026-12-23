import { describe, it, expect } from "vitest";
import {
  validatePalletStackingHeight,
  calculateMaxPalletStack,
  validatePalletStability,
} from "../src/warehouse-pallet-stacking.js";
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

describe("validatePalletStackingHeight", () => {
  it("throws when the item is missing", () => {
    expect(() => validatePalletStackingHeight(null as unknown as WarehouseItem, 1)).toThrow("Item required");
  });

  it("throws when the item is undefined", () => {
    expect(() => validatePalletStackingHeight(undefined as unknown as WarehouseItem, 1)).toThrow("Item required");
  });

  it("throws when the stack height is negative", () => {
    expect(() => validatePalletStackingHeight(makeItem(), -0.1)).toThrow("Stack height cannot be negative");
  });

  it("accepts a stack height of zero", () => {
    expect(validatePalletStackingHeight(makeItem(), 0)).toBe(true);
  });

  it("accepts a fragile item at exactly 1.2m", () => {
    expect(validatePalletStackingHeight(makeItem({ isFragile: true }), 1.2)).toBe(true);
  });

  it("rejects a fragile item just above 1.2m", () => {
    expect(validatePalletStackingHeight(makeItem({ isFragile: true }), 1.21)).toBe(false);
  });

  it("accepts a non-fragile item above 1.2m but at or below 3.0m", () => {
    expect(validatePalletStackingHeight(makeItem(), 2.5)).toBe(true);
  });

  it("accepts a non-fragile item at exactly 3.0m", () => {
    expect(validatePalletStackingHeight(makeItem(), 3.0)).toBe(true);
  });

  it("rejects a non-fragile item just above 3.0m", () => {
    expect(validatePalletStackingHeight(makeItem(), 3.01)).toBe(false);
  });
});

describe("calculateMaxPalletStack", () => {
  it("throws when the item is missing", () => {
    expect(() => calculateMaxPalletStack(null as unknown as WarehouseItem)).toThrow("Item required");
  });

  it("throws when the item is undefined", () => {
    expect(() => calculateMaxPalletStack(undefined as unknown as WarehouseItem)).toThrow("Item required");
  });

  it("returns 2 for a fragile item", () => {
    expect(calculateMaxPalletStack(makeItem({ isFragile: true }))).toBe(2);
  });

  it("returns 2 for a fragile item even when it is heavy", () => {
    expect(calculateMaxPalletStack(makeItem({ isFragile: true, weightKg: 120 }))).toBe(2);
  });

  it("returns 3 for a non-fragile item heavier than 50kg", () => {
    expect(calculateMaxPalletStack(makeItem({ weightKg: 50.1 }))).toBe(3);
  });

  it("returns 5 for a non-fragile item of exactly 50kg", () => {
    expect(calculateMaxPalletStack(makeItem({ weightKg: 50 }))).toBe(5);
  });

  it("returns 5 for a light non-fragile item", () => {
    expect(calculateMaxPalletStack(makeItem({ weightKg: 10 }))).toBe(5);
  });
});

describe("validatePalletStability", () => {
  it("throws when the item is missing", () => {
    expect(() => validatePalletStability(null as unknown as WarehouseItem, 1)).toThrow(
      "Item and positive base width required",
    );
  });

  it("throws when the base width is zero", () => {
    expect(() => validatePalletStability(makeItem(), 0)).toThrow("Item and positive base width required");
  });

  it("throws when the base width is negative", () => {
    expect(() => validatePalletStability(makeItem(), -1)).toThrow("Item and positive base width required");
  });

  it("accepts a height ratio exactly equal to 4.0", () => {
    // volume 4 / (1 * 1) = 4.0
    expect(validatePalletStability(makeItem({ volumeCubicMeters: 4 }), 1)).toBe(true);
  });

  it("rejects a height ratio just above 4.0", () => {
    // volume 4.01 / (1 * 1) = 4.01
    expect(validatePalletStability(makeItem({ volumeCubicMeters: 4.01 }), 1)).toBe(false);
  });

  it("uses the squared base width when computing the ratio", () => {
    // volume 16 / (2 * 2) = 4.0 -> accepted
    expect(validatePalletStability(makeItem({ volumeCubicMeters: 16 }), 2)).toBe(true);
    // volume 16 / (1 * 1) = 16 -> rejected
    expect(validatePalletStability(makeItem({ volumeCubicMeters: 16 }), 1)).toBe(false);
  });

  it("accepts a small item on a wide base", () => {
    expect(validatePalletStability(makeItem({ volumeCubicMeters: 0.1 }), 1.2)).toBe(true);
  });
});
