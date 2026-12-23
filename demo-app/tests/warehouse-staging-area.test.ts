import { describe, it, expect } from "vitest";
import {
  validateStagingAreaCapacity,
  calculateStagingAreaFootprint,
  groupStagingItemsByZone,
} from "../src/warehouse-staging-area.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "sku-1",
    quantity: 1,
    weightKg: 1,
    volumeCubicMeters: 1,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateStagingAreaCapacity", () => {
  it("throws when items are missing", () => {
    expect(() => validateStagingAreaCapacity(null as unknown as WarehouseItem[], 10)).toThrow(
      "Items required",
    );
  });

  it("throws when items are undefined", () => {
    expect(() => validateStagingAreaCapacity(undefined as unknown as WarehouseItem[], 10)).toThrow(
      "Items required",
    );
  });

  it("throws when the max staging weight is negative", () => {
    expect(() => validateStagingAreaCapacity([makeItem()], -1)).toThrow(
      "Max staging weight cannot be negative",
    );
  });

  it("checks items before the max weight", () => {
    expect(() => validateStagingAreaCapacity(null as unknown as WarehouseItem[], -1)).toThrow(
      "Items required",
    );
  });

  it("returns true for an empty item list", () => {
    expect(validateStagingAreaCapacity([], 10)).toBe(true);
  });

  it("returns true for an empty item list with a zero max weight", () => {
    expect(validateStagingAreaCapacity([], 0)).toBe(true);
  });

  it("returns true when total weight is under the max", () => {
    expect(validateStagingAreaCapacity([makeItem({ weightKg: 2, quantity: 3 })], 10)).toBe(true);
  });

  it("returns true when total weight equals the max exactly", () => {
    expect(validateStagingAreaCapacity([makeItem({ weightKg: 5, quantity: 2 })], 10)).toBe(true);
  });

  it("returns false when total weight exceeds the max", () => {
    expect(validateStagingAreaCapacity([makeItem({ weightKg: 5, quantity: 3 })], 10)).toBe(false);
  });

  it("sums weight across multiple items", () => {
    const items = [
      makeItem({ sku: "a", weightKg: 4, quantity: 1 }),
      makeItem({ sku: "b", weightKg: 3, quantity: 2 }),
    ];
    expect(validateStagingAreaCapacity(items, 10)).toBe(true);
    expect(validateStagingAreaCapacity(items, 9.99)).toBe(false);
  });

  it("returns true for zero-weight items against a zero max", () => {
    expect(validateStagingAreaCapacity([makeItem({ weightKg: 0, quantity: 5 })], 0)).toBe(true);
  });

  it("returns false for any positive weight against a zero max", () => {
    expect(validateStagingAreaCapacity([makeItem({ weightKg: 0.5, quantity: 1 })], 0)).toBe(false);
  });
});

describe("calculateStagingAreaFootprint", () => {
  it("throws when items are missing", () => {
    expect(() => calculateStagingAreaFootprint(null as unknown as WarehouseItem[])).toThrow(
      "Items required",
    );
  });

  it("throws when an item has a negative volume", () => {
    expect(() =>
      calculateStagingAreaFootprint([makeItem({ volumeCubicMeters: -1 })]),
    ).toThrow("Volumes and quantities cannot be negative");
  });

  it("throws when an item has a negative quantity", () => {
    expect(() => calculateStagingAreaFootprint([makeItem({ quantity: -2 })])).toThrow(
      "Volumes and quantities cannot be negative",
    );
  });

  it("returns 0 for an empty item list", () => {
    expect(calculateStagingAreaFootprint([])).toBe(0);
  });

  it("divides total volume by a 3 metre ceiling height", () => {
    expect(calculateStagingAreaFootprint([makeItem({ volumeCubicMeters: 3, quantity: 1 })])).toBe(1);
  });

  it("multiplies volume by quantity", () => {
    expect(calculateStagingAreaFootprint([makeItem({ volumeCubicMeters: 1, quantity: 6 })])).toBe(2);
  });

  it("rounds the footprint to two decimal places", () => {
    expect(calculateStagingAreaFootprint([makeItem({ volumeCubicMeters: 1, quantity: 1 })])).toBe(
      0.33,
    );
    expect(calculateStagingAreaFootprint([makeItem({ volumeCubicMeters: 1, quantity: 2 })])).toBe(
      0.67,
    );
  });

  it("sums footprints across multiple items", () => {
    const items = [
      makeItem({ sku: "a", volumeCubicMeters: 1.5, quantity: 2 }),
      makeItem({ sku: "b", volumeCubicMeters: 0.75, quantity: 4 }),
    ];
    // (3 + 3) / 3 = 2
    expect(calculateStagingAreaFootprint(items)).toBe(2);
  });

  it("returns 0 when every item has zero volume or quantity", () => {
    const items = [
      makeItem({ volumeCubicMeters: 0, quantity: 5 }),
      makeItem({ volumeCubicMeters: 4, quantity: 0 }),
    ];
    expect(calculateStagingAreaFootprint(items)).toBe(0);
  });

  it("ignores weight and zone when computing footprint", () => {
    expect(
      calculateStagingAreaFootprint([
        makeItem({ volumeCubicMeters: 3, quantity: 1, weightKg: 999, zone: "Z" }),
      ]),
    ).toBe(1);
  });
});

describe("groupStagingItemsByZone", () => {
  it("throws when items are missing", () => {
    expect(() => groupStagingItemsByZone(null as unknown as WarehouseItem[])).toThrow(
      "Items required",
    );
  });

  it("throws when an item has no zone", () => {
    expect(() => groupStagingItemsByZone([makeItem({ zone: "" })])).toThrow(
      "Item zone required",
    );
  });

  it("returns an empty object for an empty item list", () => {
    expect(groupStagingItemsByZone([])).toEqual({});
  });

  it("places a single item under its zone", () => {
    const item = makeItem({ sku: "only", zone: "B" });
    expect(groupStagingItemsByZone([item])).toEqual({ B: [item] });
  });

  it("groups items by zone and keeps input order within each zone", () => {
    const a1 = makeItem({ sku: "a1", zone: "A" });
    const b1 = makeItem({ sku: "b1", zone: "B" });
    const a2 = makeItem({ sku: "a2", zone: "A" });
    expect(groupStagingItemsByZone([a1, b1, a2])).toEqual({
      A: [a1, a2],
      B: [b1],
    });
  });

  it("keeps the same item object references", () => {
    const item = makeItem({ zone: "C" });
    const grouped = groupStagingItemsByZone([item]);
    expect(grouped.C[0]).toBe(item);
  });

  it("does not mutate the input array", () => {
    const items = [makeItem({ sku: "x", zone: "A" }), makeItem({ sku: "y", zone: "B" })];
    const snapshot = [...items];
    groupStagingItemsByZone(items);
    expect(items).toEqual(snapshot);
  });
});
