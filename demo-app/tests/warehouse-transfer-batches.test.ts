import { describe, it, expect } from "vitest";
import {
  splitTransferBatchByWeight,
  validateTransferBatchIntegrity,
  estimateTransferBatchCost,
} from "../src/warehouse-transfer-batches.js";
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

describe("splitTransferBatchByWeight", () => {
  it("throws when items are missing", () => {
    expect(() =>
      splitTransferBatchByWeight(null as unknown as WarehouseItem[], 10),
    ).toThrow("Items required");
  });

  it("throws when max batch weight is zero", () => {
    expect(() => splitTransferBatchByWeight([item()], 0)).toThrow(
      "Max batch weight must be positive",
    );
  });

  it("throws when max batch weight is negative", () => {
    expect(() => splitTransferBatchByWeight([item()], -5)).toThrow(
      "Max batch weight must be positive",
    );
  });

  it("returns no batches for an empty item list", () => {
    expect(splitTransferBatchByWeight([], 10)).toEqual([]);
  });

  it("returns no batches when every item has zero quantity", () => {
    expect(splitTransferBatchByWeight([item({ quantity: 0 })], 10)).toEqual([]);
  });

  it("keeps a single item in one batch when the total weight fits", () => {
    const result = splitTransferBatchByWeight([item({ quantity: 3, weightKg: 1 })], 10);
    expect(result).toHaveLength(1);
    expect(result[0]).toHaveLength(1);
    expect(result[0][0].quantity).toBe(3);
  });

  it("accepts a batch whose weight exactly equals the limit", () => {
    const result = splitTransferBatchByWeight([item({ quantity: 5, weightKg: 1 })], 5);
    expect(result).toHaveLength(1);
    expect(result[0][0].quantity).toBe(5);
  });

  it("packs several items into one batch while they fit", () => {
    const result = splitTransferBatchByWeight(
      [
        item({ sku: "A", quantity: 1, weightKg: 1 }),
        item({ sku: "B", quantity: 2, weightKg: 1 }),
      ],
      5,
    );
    expect(result).toHaveLength(1);
    expect(result[0].map((i) => [i.sku, i.quantity])).toEqual([
      ["A", 1],
      ["B", 2],
    ]);
  });

  it("starts a new batch when the next item would exceed the limit", () => {
    const result = splitTransferBatchByWeight(
      [
        item({ sku: "X", quantity: 1, weightKg: 3 }),
        item({ sku: "Y", quantity: 1, weightKg: 3 }),
      ],
      5,
    );
    expect(result.map((b) => b.map((i) => i.sku))).toEqual([["X"], ["Y"]]);
  });

  it("splits a single item's quantity across batches when it exceeds the limit", () => {
    const result = splitTransferBatchByWeight([item({ quantity: 5, weightKg: 2 })], 5);
    expect(result.map((b) => b.map((i) => i.quantity))).toEqual([[2], [2], [1]]);
  });

  it("gives a zero-weight item a single batch without forcing splits", () => {
    const result = splitTransferBatchByWeight([item({ quantity: 4, weightKg: 0 })], 5);
    expect(result).toHaveLength(1);
    expect(result[0][0].quantity).toBe(4);
  });

  it("places a unit heavier than the limit in its own batch", () => {
    const result = splitTransferBatchByWeight([item({ quantity: 2, weightKg: 10 })], 5);
    expect(result.map((b) => b.map((i) => i.quantity))).toEqual([[1], [1]]);
  });

  it("preserves the total unit count across all batches", () => {
    const items = [
      item({ sku: "A", quantity: 7, weightKg: 2 }),
      item({ sku: "B", quantity: 4, weightKg: 1.5 }),
    ];
    const result = splitTransferBatchByWeight(items, 5);
    const total = result.reduce(
      (sum, batch) => sum + batch.reduce((s, i) => s + i.quantity, 0),
      0,
    );
    expect(total).toBe(11);
  });

  it("keeps non-quantity fields on the split copies", () => {
    const result = splitTransferBatchByWeight(
      [item({ sku: "F-1", quantity: 2, weightKg: 4, isFragile: true, zone: "C" })],
      5,
    );
    for (const batch of result) {
      for (const i of batch) {
        expect(i.sku).toBe("F-1");
        expect(i.isFragile).toBe(true);
        expect(i.zone).toBe("C");
        expect(i.weightKg).toBe(4);
      }
    }
  });

  it("does not mutate the input items", () => {
    const original = item({ quantity: 5, weightKg: 2 });
    splitTransferBatchByWeight([original], 5);
    expect(original.quantity).toBe(5);
  });
});

describe("validateTransferBatchIntegrity", () => {
  it("throws when batches are missing", () => {
    expect(() =>
      validateTransferBatchIntegrity(null as unknown as WarehouseItem[][], [item()]),
    ).toThrow("Batches and original items required");
  });

  it("throws when original items are missing", () => {
    expect(() =>
      validateTransferBatchIntegrity([[item()]], null as unknown as WarehouseItem[]),
    ).toThrow("Batches and original items required");
  });

  it("returns true when both sides are empty", () => {
    expect(validateTransferBatchIntegrity([], [])).toBe(true);
  });

  it("returns true when batch units match the original units", () => {
    const originals = [item({ quantity: 5, weightKg: 2 })];
    const batches = splitTransferBatchByWeight(originals, 5);
    expect(validateTransferBatchIntegrity(batches, originals)).toBe(true);
  });

  it("returns false when units are missing from the batches", () => {
    const originals = [item({ quantity: 5 })];
    const batches = [[item({ quantity: 4 })]];
    expect(validateTransferBatchIntegrity(batches, originals)).toBe(false);
  });

  it("returns false when batches contain extra units", () => {
    const originals = [item({ quantity: 2 })];
    const batches = [[item({ quantity: 2 })], [item({ quantity: 1 })]];
    expect(validateTransferBatchIntegrity(batches, originals)).toBe(false);
  });
});

describe("estimateTransferBatchCost", () => {
  it("throws when batches are missing", () => {
    expect(() => estimateTransferBatchCost(null as unknown as WarehouseItem[][])).toThrow(
      "Batches required",
    );
  });

  it("returns zero for no batches", () => {
    expect(estimateTransferBatchCost([])).toBe(0);
  });

  it("charges 50 per batch", () => {
    expect(estimateTransferBatchCost([[item()]])).toBe(50);
    expect(estimateTransferBatchCost([[item()], [item()], [item()]])).toBe(150);
  });

  it("counts empty batches at the same flat rate", () => {
    expect(estimateTransferBatchCost([[], []])).toBe(100);
  });

  it("ignores the size and weight of batch contents", () => {
    const heavy = [item({ quantity: 50, weightKg: 100 }), item({ quantity: 10 })];
    expect(estimateTransferBatchCost([heavy])).toBe(50);
  });
});
