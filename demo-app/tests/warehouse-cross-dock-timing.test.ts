import { describe, it, expect } from "vitest";
import {
  validateCrossDockTiming,
  calculateCrossDockTurnaroundTime,
  validateCrossDockBatchLimit,
} from "../src/warehouse-cross-dock-timing.js";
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

describe("validateCrossDockTiming", () => {
  it("throws when the item is missing", () => {
    expect(() => validateCrossDockTiming(null as unknown as WarehouseItem, 8, 12)).toThrow("Item required");
  });

  it("throws 'Item required' before checking hours when the item is missing", () => {
    expect(() => validateCrossDockTiming(undefined as unknown as WarehouseItem, 25, -1)).toThrow("Item required");
  });

  it("throws when the arrival hour is below 0", () => {
    expect(() => validateCrossDockTiming(makeItem(), -1, 5)).toThrow("Hours must be between 0 and 23");
  });

  it("throws when the arrival hour is above 23", () => {
    expect(() => validateCrossDockTiming(makeItem(), 24, 23)).toThrow("Hours must be between 0 and 23");
  });

  it("throws when the departure hour is below 0", () => {
    expect(() => validateCrossDockTiming(makeItem(), 5, -1)).toThrow("Hours must be between 0 and 23");
  });

  it("throws when the departure hour is above 23", () => {
    expect(() => validateCrossDockTiming(makeItem(), 5, 24)).toThrow("Hours must be between 0 and 23");
  });

  it("accepts the boundary hours 0 and 23", () => {
    expect(validateCrossDockTiming(makeItem(), 0, 23)).toBe(false);
    expect(validateCrossDockTiming(makeItem(), 0, 12)).toBe(true);
    expect(validateCrossDockTiming(makeItem(), 11, 23)).toBe(true);
  });

  it("returns false when arrival equals departure", () => {
    expect(validateCrossDockTiming(makeItem(), 9, 9)).toBe(false);
  });

  it("returns false when arrival is after departure", () => {
    expect(validateCrossDockTiming(makeItem(), 15, 10)).toBe(false);
  });

  it("returns true for a same-day window shorter than 12 hours", () => {
    expect(validateCrossDockTiming(makeItem(), 8, 14)).toBe(true);
  });

  it("returns true for a window of exactly 12 hours", () => {
    expect(validateCrossDockTiming(makeItem(), 6, 18)).toBe(true);
  });

  it("returns false for a window of 13 hours", () => {
    expect(validateCrossDockTiming(makeItem(), 6, 19)).toBe(false);
  });

  it("returns false for a window longer than 12 hours", () => {
    expect(validateCrossDockTiming(makeItem(), 0, 23)).toBe(false);
  });
});

describe("calculateCrossDockTurnaroundTime", () => {
  it("throws when the arrival hour is negative", () => {
    expect(() => calculateCrossDockTurnaroundTime(-1, 5)).toThrow("Hours cannot be negative");
  });

  it("throws when the departure hour is negative", () => {
    expect(() => calculateCrossDockTurnaroundTime(5, -1)).toThrow("Hours cannot be negative");
  });

  it("computes the difference for a same-day window", () => {
    expect(calculateCrossDockTurnaroundTime(8, 14)).toBe(6);
  });

  it("returns 0 when arrival equals departure", () => {
    expect(calculateCrossDockTurnaroundTime(5, 5)).toBe(0);
  });

  it("wraps overnight windows past midnight", () => {
    expect(calculateCrossDockTurnaroundTime(22, 2)).toBe(4);
  });

  it("handles the full-day boundary values 0 and 23", () => {
    expect(calculateCrossDockTurnaroundTime(0, 23)).toBe(23);
    expect(calculateCrossDockTurnaroundTime(23, 0)).toBe(1);
  });
});

describe("validateCrossDockBatchLimit", () => {
  it("throws when the items list is missing", () => {
    expect(() => validateCrossDockBatchLimit(null as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("throws when the items list is undefined", () => {
    expect(() => validateCrossDockBatchLimit(undefined as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("returns true for an empty batch", () => {
    expect(validateCrossDockBatchLimit([])).toBe(true);
  });

  it("returns true when total units equal the 500 limit", () => {
    expect(validateCrossDockBatchLimit([makeItem({ quantity: 500 })])).toBe(true);
  });

  it("returns false when total units exceed the 500 limit by one", () => {
    expect(validateCrossDockBatchLimit([makeItem({ quantity: 501 })])).toBe(false);
  });

  it("sums quantities across multiple items", () => {
    const items = [makeItem({ quantity: 200 }), makeItem({ quantity: 300 })];
    expect(validateCrossDockBatchLimit(items)).toBe(true);
  });

  it("returns false when summed quantities exceed the limit", () => {
    const items = [makeItem({ quantity: 200 }), makeItem({ quantity: 301 })];
    expect(validateCrossDockBatchLimit(items)).toBe(false);
  });

  it("counts zero-quantity items without affecting the total", () => {
    const items = [makeItem({ quantity: 0 }), makeItem({ quantity: 500 })];
    expect(validateCrossDockBatchLimit(items)).toBe(true);
  });
});
