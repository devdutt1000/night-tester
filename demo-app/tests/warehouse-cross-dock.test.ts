import { describe, it, expect } from "vitest";
import {
  validateCrossDockEligibility,
  calculateCrossDockEfficiencyScore,
  sortItemsForCrossDock,
} from "../src/warehouse-cross-dock.js";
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

describe("validateCrossDockEligibility", () => {
  it("throws 'Item required' when the item is null", () => {
    expect(() => validateCrossDockEligibility(null as unknown as WarehouseItem, true)).toThrow("Item required");
  });

  it("throws 'Item required' when the item is undefined", () => {
    expect(() => validateCrossDockEligibility(undefined as unknown as WarehouseItem, false)).toThrow("Item required");
  });

  it("throws before checking the pending order when the item is missing", () => {
    expect(() => validateCrossDockEligibility(null as unknown as WarehouseItem, false)).toThrow("Item required");
  });

  it("returns false when there is no pending order", () => {
    expect(validateCrossDockEligibility(makeItem(), false)).toBe(false);
  });

  it("returns false when there is no pending order even for a light item", () => {
    expect(validateCrossDockEligibility(makeItem({ weightKg: 1 }), false)).toBe(false);
  });

  it("returns true for a pending order with a light item", () => {
    expect(validateCrossDockEligibility(makeItem({ weightKg: 5 }), true)).toBe(true);
  });

  it("returns true at the 35 kg weight boundary", () => {
    expect(validateCrossDockEligibility(makeItem({ weightKg: 35 }), true)).toBe(true);
  });

  it("returns false just above the 35 kg weight boundary", () => {
    expect(validateCrossDockEligibility(makeItem({ weightKg: 35.01 }), true)).toBe(false);
  });

  it("returns false for an item heavier than 35 kg", () => {
    expect(validateCrossDockEligibility(makeItem({ weightKg: 36 }), true)).toBe(false);
  });

  it("ignores fragility and zone when deciding eligibility", () => {
    expect(validateCrossDockEligibility(makeItem({ isFragile: true, zone: "Z" }), true)).toBe(true);
  });
});

describe("calculateCrossDockEfficiencyScore", () => {
  it("throws 'Items required' when the items list is null", () => {
    expect(() => calculateCrossDockEfficiencyScore(null as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("throws 'Items required' when the items list is undefined", () => {
    expect(() => calculateCrossDockEfficiencyScore(undefined as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("scores an item under 10 kg as 10", () => {
    expect(calculateCrossDockEfficiencyScore([makeItem({ weightKg: 9 })])).toBe(10);
  });

  it("scores an item of exactly 10 kg as 5", () => {
    expect(calculateCrossDockEfficiencyScore([makeItem({ weightKg: 10 })])).toBe(5);
  });

  it("scores an item just under 10 kg as 10", () => {
    expect(calculateCrossDockEfficiencyScore([makeItem({ weightKg: 9.99 })])).toBe(10);
  });

  it("scores a heavy item as 5", () => {
    expect(calculateCrossDockEfficiencyScore([makeItem({ weightKg: 30 })])).toBe(5);
  });

  it("averages the item scores", () => {
    const items = [makeItem({ weightKg: 5 }), makeItem({ weightKg: 20 })];
    // (10 + 5) / 2 = 7.5 rounds up to 8
    expect(calculateCrossDockEfficiencyScore(items)).toBe(8);
  });

  it("rounds the average down when the fractional part is below .5", () => {
    const items = [makeItem({ weightKg: 5 }), makeItem({ weightKg: 5 }), makeItem({ weightKg: 20 })];
    // (10 + 10 + 5) / 3 = 8.33 rounds to 8
    expect(calculateCrossDockEfficiencyScore(items)).toBe(8);
  });

  it("rounds the average up when the fractional part is above .5", () => {
    const items = [makeItem({ weightKg: 5 }), makeItem({ weightKg: 20 }), makeItem({ weightKg: 20 })];
    // (10 + 5 + 5) / 3 = 6.67 rounds to 7
    expect(calculateCrossDockEfficiencyScore(items)).toBe(7);
  });

  it("returns 10 when every item is light", () => {
    const items = [makeItem({ weightKg: 1 }), makeItem({ weightKg: 2 })];
    expect(calculateCrossDockEfficiencyScore(items)).toBe(10);
  });

  it("returns 5 when every item is heavy", () => {
    const items = [makeItem({ weightKg: 15 }), makeItem({ weightKg: 25 })];
    expect(calculateCrossDockEfficiencyScore(items)).toBe(5);
  });

  it("returns NaN for an empty list (current behavior: 0 / 0)", () => {
    expect(calculateCrossDockEfficiencyScore([])).toBeNaN();
  });
});

describe("sortItemsForCrossDock", () => {
  it("throws 'Items required' when the items list is null", () => {
    expect(() => sortItemsForCrossDock(null as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("throws 'Items required' when the items list is undefined", () => {
    expect(() => sortItemsForCrossDock(undefined as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("returns an empty array for an empty input", () => {
    expect(sortItemsForCrossDock([])).toEqual([]);
  });

  it("returns a single item unchanged", () => {
    const item = makeItem({ sku: "only", weightKg: 4 });
    expect(sortItemsForCrossDock([item])).toEqual([item]);
  });

  it("sorts items by ascending weight", () => {
    const heavy = makeItem({ sku: "heavy", weightKg: 30 });
    const light = makeItem({ sku: "light", weightKg: 2 });
    const mid = makeItem({ sku: "mid", weightKg: 12 });
    const sorted = sortItemsForCrossDock([heavy, light, mid]);
    expect(sorted.map((i) => i.sku)).toEqual(["light", "mid", "heavy"]);
  });

  it("keeps the original relative order of items with equal weight", () => {
    const first = makeItem({ sku: "first", weightKg: 7 });
    const second = makeItem({ sku: "second", weightKg: 7 });
    const sorted = sortItemsForCrossDock([first, second]);
    expect(sorted.map((i) => i.sku)).toEqual(["first", "second"]);
  });

  it("does not mutate the input array", () => {
    const items = [makeItem({ sku: "b", weightKg: 9 }), makeItem({ sku: "a", weightKg: 1 })];
    const snapshot = [...items];
    sortItemsForCrossDock(items);
    expect(items).toEqual(snapshot);
    expect(items.map((i) => i.sku)).toEqual(["b", "a"]);
  });

  it("returns a new array instance rather than the input reference", () => {
    const items = [makeItem({ weightKg: 3 })];
    const sorted = sortItemsForCrossDock(items);
    expect(sorted).not.toBe(items);
  });
});
