import { describe, it, expect } from "vitest";
import {
  validateStockReplenishmentTrigger,
  calculateReplenishmentQuantity,
  filterItemsNeedingReplenishment,
} from "../src/warehouse-transfer-replenish.js";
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

describe("validateStockReplenishmentTrigger", () => {
  it("throws when current stock is negative", () => {
    expect(() => validateStockReplenishmentTrigger(-1, 5)).toThrow(
      "Stock and reorder point cannot be negative",
    );
  });

  it("throws when the reorder point is negative", () => {
    expect(() => validateStockReplenishmentTrigger(5, -1)).toThrow(
      "Stock and reorder point cannot be negative",
    );
  });

  it("throws when both values are negative", () => {
    expect(() => validateStockReplenishmentTrigger(-2, -3)).toThrow(
      "Stock and reorder point cannot be negative",
    );
  });

  it("returns true when stock is below the reorder point", () => {
    expect(validateStockReplenishmentTrigger(3, 10)).toBe(true);
  });

  it("returns true when stock equals the reorder point", () => {
    expect(validateStockReplenishmentTrigger(10, 10)).toBe(true);
  });

  it("returns false when stock is above the reorder point", () => {
    expect(validateStockReplenishmentTrigger(11, 10)).toBe(false);
  });

  it("accepts zero for both values and triggers at zero stock", () => {
    expect(validateStockReplenishmentTrigger(0, 0)).toBe(true);
  });

  it("triggers at zero stock against a positive reorder point", () => {
    expect(validateStockReplenishmentTrigger(0, 5)).toBe(true);
  });
});

describe("calculateReplenishmentQuantity", () => {
  it("throws when current stock is negative", () => {
    expect(() => calculateReplenishmentQuantity(-1, 10)).toThrow(
      "Stock quantities cannot be negative",
    );
  });

  it("throws when target stock is negative", () => {
    expect(() => calculateReplenishmentQuantity(5, -1)).toThrow(
      "Stock quantities cannot be negative",
    );
  });

  it("returns 0 when current stock equals the target", () => {
    expect(calculateReplenishmentQuantity(10, 10)).toBe(0);
  });

  it("returns 0 when current stock exceeds the target", () => {
    expect(calculateReplenishmentQuantity(12, 10)).toBe(0);
  });

  it("returns the deficit when current stock is below the target", () => {
    expect(calculateReplenishmentQuantity(4, 10)).toBe(6);
  });

  it("returns the full target when current stock is zero", () => {
    expect(calculateReplenishmentQuantity(0, 7)).toBe(7);
  });

  it("returns 0 when both current stock and target are zero", () => {
    expect(calculateReplenishmentQuantity(0, 0)).toBe(0);
  });
});

describe("filterItemsNeedingReplenishment", () => {
  it("throws when items is null", () => {
    expect(() =>
      filterItemsNeedingReplenishment(null as unknown as WarehouseItem[], 5),
    ).toThrow("Items required");
  });

  it("throws when items is undefined", () => {
    expect(() =>
      filterItemsNeedingReplenishment(undefined as unknown as WarehouseItem[], 5),
    ).toThrow("Items required");
  });

  it("throws when the reorder threshold is negative", () => {
    expect(() => filterItemsNeedingReplenishment([makeItem()], -1)).toThrow(
      "Reorder threshold cannot be negative",
    );
  });

  it("checks the items before the threshold", () => {
    expect(() =>
      filterItemsNeedingReplenishment(null as unknown as WarehouseItem[], -1),
    ).toThrow("Items required");
  });

  it("returns an empty array for an empty list", () => {
    expect(filterItemsNeedingReplenishment([], 5)).toEqual([]);
  });

  it("keeps items whose quantity is below the threshold", () => {
    const low = makeItem({ sku: "LOW", quantity: 2 });
    const high = makeItem({ sku: "HIGH", quantity: 20 });
    expect(filterItemsNeedingReplenishment([low, high], 5)).toEqual([low]);
  });

  it("keeps items whose quantity equals the threshold", () => {
    const atThreshold = makeItem({ sku: "EDGE", quantity: 5 });
    expect(filterItemsNeedingReplenishment([atThreshold], 5)).toEqual([atThreshold]);
  });

  it("excludes items whose quantity is above the threshold", () => {
    expect(filterItemsNeedingReplenishment([makeItem({ quantity: 6 })], 5)).toEqual([]);
  });

  it("includes zero-quantity items when the threshold is zero", () => {
    const empty = makeItem({ sku: "EMPTY", quantity: 0 });
    expect(filterItemsNeedingReplenishment([empty], 0)).toEqual([empty]);
  });

  it("preserves the original item order", () => {
    const a = makeItem({ sku: "A", quantity: 1 });
    const b = makeItem({ sku: "B", quantity: 2 });
    const c = makeItem({ sku: "C", quantity: 3 });
    expect(filterItemsNeedingReplenishment([c, a, b], 3)).toEqual([c, a, b]);
  });

  it("does not mutate the input array", () => {
    const items = [makeItem({ quantity: 1 }), makeItem({ quantity: 50 })];
    const snapshot = [...items];
    filterItemsNeedingReplenishment(items, 5);
    expect(items).toEqual(snapshot);
  });
});
