import { describe, it, expect } from "vitest";
import {
  validateStockTransferRules,
  calculateTransferBatchWeight,
  validateTransferWeightLimit,
  prioritizeStockTransfer,
} from "../src/warehouse-stock-transfer.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function item(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "SKU-1",
    quantity: 1,
    weightKg: 1,
    volumeCubicMeters: 0.01,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateStockTransferRules", () => {
  it("returns true for a valid non-fragile transfer", () => {
    expect(validateStockTransferRules(item(), "A", "B")).toBe(true);
  });

  it("throws when the item is missing", () => {
    expect(() =>
      validateStockTransferRules(null as unknown as WarehouseItem, "A", "B"),
    ).toThrow("Item and source/target zones required");
  });

  it("throws when the source zone is empty", () => {
    expect(() => validateStockTransferRules(item(), "", "B")).toThrow(
      "Item and source/target zones required",
    );
  });

  it("throws when the target zone is empty", () => {
    expect(() => validateStockTransferRules(item(), "A", "")).toThrow(
      "Item and source/target zones required",
    );
  });

  it("throws when source and target zones are identical", () => {
    expect(() => validateStockTransferRules(item(), "A", "A")).toThrow(
      "Source and target zones must be different",
    );
  });

  it("treats zone names as case-sensitive when checking for identical zones", () => {
    expect(validateStockTransferRules(item(), "a", "A")).toBe(true);
  });

  it("throws when quantity is zero", () => {
    expect(() => validateStockTransferRules(item({ quantity: 0 }), "A", "B")).toThrow(
      "Transfer quantity must be positive",
    );
  });

  it("throws when quantity is negative", () => {
    expect(() => validateStockTransferRules(item({ quantity: -2 }), "A", "B")).toThrow(
      "Transfer quantity must be positive",
    );
  });

  it("returns false for a fragile item transferred to HAZARD", () => {
    expect(
      validateStockTransferRules(item({ isFragile: true }), "A", "HAZARD"),
    ).toBe(false);
  });

  it("matches the HAZARD target zone case-insensitively for fragile items", () => {
    expect(
      validateStockTransferRules(item({ isFragile: true }), "A", "hazard"),
    ).toBe(false);
    expect(
      validateStockTransferRules(item({ isFragile: true }), "A", "Hazard"),
    ).toBe(false);
  });

  it("allows a non-fragile item to be transferred to HAZARD", () => {
    expect(validateStockTransferRules(item({ isFragile: false }), "A", "HAZARD")).toBe(true);
  });

  it("allows a fragile item to be transferred to a non-hazard zone", () => {
    expect(validateStockTransferRules(item({ isFragile: true }), "A", "C")).toBe(true);
  });

  it("checks the quantity rule before the fragile/hazard rule", () => {
    expect(() =>
      validateStockTransferRules(item({ isFragile: true, quantity: 0 }), "A", "HAZARD"),
    ).toThrow("Transfer quantity must be positive");
  });
});

describe("calculateTransferBatchWeight", () => {
  it("returns 0 for an empty list", () => {
    expect(calculateTransferBatchWeight([])).toBe(0);
  });

  it("multiplies weight by quantity and sums across items", () => {
    const items = [
      item({ weightKg: 2, quantity: 3 }),
      item({ weightKg: 1.5, quantity: 2 }),
    ];
    expect(calculateTransferBatchWeight(items)).toBe(9);
  });

  it("rounds the total to two decimal places", () => {
    const items = [
      item({ weightKg: 2.5, quantity: 2 }),
      item({ weightKg: 0.333, quantity: 3 }),
    ];
    // 5 + 0.999 = 5.999 -> 6.00
    expect(calculateTransferBatchWeight(items)).toBe(6);
  });

  it("avoids floating point drift in the total", () => {
    const items = [item({ weightKg: 0.1, quantity: 3 })];
    expect(calculateTransferBatchWeight(items)).toBe(0.3);
  });

  it("counts a zero-quantity item as contributing nothing", () => {
    const items = [item({ weightKg: 10, quantity: 0 }), item({ weightKg: 2, quantity: 1 })];
    expect(calculateTransferBatchWeight(items)).toBe(2);
  });

  it("throws when the items list is null or undefined", () => {
    expect(() => calculateTransferBatchWeight(null as unknown as WarehouseItem[])).toThrow(
      "Items list required",
    );
    expect(() =>
      calculateTransferBatchWeight(undefined as unknown as WarehouseItem[]),
    ).toThrow("Items list required");
  });

  it("throws when an item has a negative weight", () => {
    expect(() => calculateTransferBatchWeight([item({ weightKg: -1 })])).toThrow(
      "Weights and quantities cannot be negative",
    );
  });

  it("throws when an item has a negative quantity", () => {
    expect(() => calculateTransferBatchWeight([item({ quantity: -1 })])).toThrow(
      "Weights and quantities cannot be negative",
    );
  });
});

describe("validateTransferWeightLimit", () => {
  it("returns true when the batch weight is below the limit", () => {
    const items = [item({ weightKg: 2, quantity: 3 })];
    expect(validateTransferWeightLimit(items, 10)).toBe(true);
  });

  it("returns true when the batch weight equals the limit", () => {
    const items = [item({ weightKg: 2, quantity: 3 })];
    expect(validateTransferWeightLimit(items, 6)).toBe(true);
  });

  it("returns false when the batch weight exceeds the limit", () => {
    const items = [item({ weightKg: 2, quantity: 3 })];
    expect(validateTransferWeightLimit(items, 5.99)).toBe(false);
  });

  it("returns true for an empty list against a zero limit", () => {
    expect(validateTransferWeightLimit([], 0)).toBe(true);
  });

  it("throws when the items list is missing", () => {
    expect(() =>
      validateTransferWeightLimit(null as unknown as WarehouseItem[], 10),
    ).toThrow("Items required");
  });

  it("throws when the max allowed weight is negative", () => {
    expect(() => validateTransferWeightLimit([item()], -1)).toThrow(
      "Max allowed weight cannot be negative",
    );
  });

  it("checks the items list before the max weight", () => {
    expect(() =>
      validateTransferWeightLimit(null as unknown as WarehouseItem[], -1),
    ).toThrow("Items required");
  });

  it("propagates batch weight errors for negative item values", () => {
    expect(() => validateTransferWeightLimit([item({ weightKg: -2 })], 10)).toThrow(
      "Weights and quantities cannot be negative",
    );
  });
});

describe("prioritizeStockTransfer", () => {
  it("returns an empty array for an empty list", () => {
    expect(prioritizeStockTransfer([])).toEqual([]);
  });

  it("orders non-fragile items heavier-first, then fragile items heavier-first", () => {
    const a = item({ sku: "A", weightKg: 5, isFragile: true });
    const b = item({ sku: "B", weightKg: 1, isFragile: false });
    const c = item({ sku: "C", weightKg: 3, isFragile: false });
    const d = item({ sku: "D", weightKg: 2, isFragile: true });

    const result = prioritizeStockTransfer([a, b, c, d]);

    expect(result.map((i) => i.sku)).toEqual(["C", "B", "A", "D"]);
  });

  it("places a fragile item after a lighter non-fragile item", () => {
    const fragileHeavy = item({ sku: "F", weightKg: 100, isFragile: true });
    const lightNormal = item({ sku: "N", weightKg: 0.5, isFragile: false });

    const result = prioritizeStockTransfer([fragileHeavy, lightNormal]);

    expect(result.map((i) => i.sku)).toEqual(["N", "F"]);
  });

  it("does not mutate the input array", () => {
    const items = [
      item({ sku: "X", weightKg: 1, isFragile: true }),
      item({ sku: "Y", weightKg: 2, isFragile: false }),
    ];
    const originalOrder = items.map((i) => i.sku);

    prioritizeStockTransfer(items);

    expect(items.map((i) => i.sku)).toEqual(originalOrder);
  });

  it("returns a new array instance", () => {
    const items = [item()];
    const result = prioritizeStockTransfer(items);

    expect(result).not.toBe(items);
    expect(result).toHaveLength(1);
  });

  it("throws when the items list is null or undefined", () => {
    expect(() => prioritizeStockTransfer(null as unknown as WarehouseItem[])).toThrow(
      "Items required",
    );
    expect(() => prioritizeStockTransfer(undefined as unknown as WarehouseItem[])).toThrow(
      "Items required",
    );
  });
});
