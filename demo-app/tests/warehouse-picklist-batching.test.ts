import { describe, it, expect } from "vitest";
import {
  estimatePickDurationMinutes,
  splitPickListBatch,
  validatePickBatchCapacity,
} from "../src/warehouse-picklist-batching.js";
import type { PickListItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<PickListItem> = {}): PickListItem {
  return {
    itemId: "ITEM-1",
    sku: "SKU-1",
    quantity: 1,
    binId: "BIN-A",
    sequence: 1,
    ...overrides,
  };
}

describe("estimatePickDurationMinutes", () => {
  it("throws when the items list is missing", () => {
    expect(() => estimatePickDurationMinutes(null as unknown as PickListItem[])).toThrow(
      "Items list required",
    );
  });

  it("throws when the items list is undefined", () => {
    expect(() => estimatePickDurationMinutes(undefined as unknown as PickListItem[])).toThrow(
      "Items list required",
    );
  });

  it("throws when any item has zero quantity", () => {
    expect(() => estimatePickDurationMinutes([makeItem({ quantity: 0 })])).toThrow(
      "Quantity must be positive",
    );
  });

  it("throws when any item has a negative quantity", () => {
    expect(() => estimatePickDurationMinutes([makeItem({ quantity: -2 })])).toThrow(
      "Quantity must be positive",
    );
  });

  it("returns 0 for an empty list", () => {
    expect(estimatePickDurationMinutes([])).toBe(0);
  });

  it("charges 0.5 minutes per unit plus 1.5 minutes for a single bin", () => {
    // 2 * 0.5 + 1 * 1.5 = 2.5
    expect(estimatePickDurationMinutes([makeItem({ quantity: 2, binId: "BIN-A" })])).toBe(2.5);
  });

  it("counts each distinct bin once for travel time", () => {
    const items = [
      makeItem({ itemId: "I-1", quantity: 2, binId: "BIN-A" }),
      makeItem({ itemId: "I-2", quantity: 4, binId: "BIN-A" }),
    ];
    // units: (2 + 4) * 0.5 = 3; one unique bin: 1.5; total 4.5
    expect(estimatePickDurationMinutes(items)).toBe(4.5);
  });

  it("adds 1.5 minutes travel for each additional distinct bin", () => {
    const items = [
      makeItem({ itemId: "I-1", quantity: 1, binId: "BIN-A" }),
      makeItem({ itemId: "I-2", quantity: 1, binId: "BIN-B" }),
      makeItem({ itemId: "I-3", quantity: 1, binId: "BIN-C" }),
    ];
    // units: 3 * 0.5 = 1.5; three bins: 4.5; total 6
    expect(estimatePickDurationMinutes(items)).toBe(6);
  });

  it("rounds the result to one decimal place", () => {
    // 0.25 * 0.5 + 1.5 = 1.625, which rounds to 1.6
    expect(estimatePickDurationMinutes([makeItem({ quantity: 0.25 })])).toBe(1.6);
  });
});

describe("splitPickListBatch", () => {
  it("throws when the items list is missing", () => {
    expect(() => splitPickListBatch(null as unknown as PickListItem[], 2)).toThrow(
      "Items required",
    );
  });

  it("checks the items before the batch size", () => {
    expect(() => splitPickListBatch(null as unknown as PickListItem[], 0)).toThrow(
      "Items required",
    );
  });

  it("throws when the max items per batch is zero", () => {
    expect(() => splitPickListBatch([makeItem()], 0)).toThrow(
      "Max items per batch must be positive",
    );
  });

  it("throws when the max items per batch is negative", () => {
    expect(() => splitPickListBatch([makeItem()], -3)).toThrow(
      "Max items per batch must be positive",
    );
  });

  it("returns no batches for an empty list", () => {
    expect(splitPickListBatch([], 5)).toEqual([]);
  });

  it("places all items in one batch when the list is within the limit", () => {
    const items = [makeItem({ itemId: "I-1" }), makeItem({ itemId: "I-2" })];
    const batches = splitPickListBatch(items, 5);
    expect(batches).toHaveLength(1);
    expect(batches[0]).toEqual(items);
  });

  it("splits a list into full batches plus a smaller final batch", () => {
    const items = ["I-1", "I-2", "I-3", "I-4", "I-5"].map((id) => makeItem({ itemId: id }));
    const batches = splitPickListBatch(items, 2);
    expect(batches.map((b) => b.map((i) => i.itemId))).toEqual([
      ["I-1", "I-2"],
      ["I-3", "I-4"],
      ["I-5"],
    ]);
  });

  it("does not add an empty trailing batch when the list divides evenly", () => {
    const items = ["I-1", "I-2", "I-3", "I-4"].map((id) => makeItem({ itemId: id }));
    const batches = splitPickListBatch(items, 2);
    expect(batches).toHaveLength(2);
    expect(batches.every((b) => b.length === 2)).toBe(true);
  });

  it("puts each item in its own batch when the limit is one", () => {
    const items = ["I-1", "I-2", "I-3"].map((id) => makeItem({ itemId: id }));
    const batches = splitPickListBatch(items, 1);
    expect(batches).toHaveLength(3);
    expect(batches.every((b) => b.length === 1)).toBe(true);
  });

  it("keeps original item order and object identity across batches", () => {
    const items = ["I-1", "I-2", "I-3"].map((id) => makeItem({ itemId: id }));
    const batches = splitPickListBatch(items, 2);
    expect(batches.flat()).toEqual(items);
    expect(batches[0][0]).toBe(items[0]);
    expect(batches[1][0]).toBe(items[2]);
  });
});

describe("validatePickBatchCapacity", () => {
  it("throws when the items list is missing", () => {
    expect(() => validatePickBatchCapacity(null as unknown as PickListItem[], 10)).toThrow(
      "Items required",
    );
  });

  it("checks the items before the capacity", () => {
    expect(() => validatePickBatchCapacity(null as unknown as PickListItem[], -1)).toThrow(
      "Items required",
    );
  });

  it("throws when the max total units is negative", () => {
    expect(() => validatePickBatchCapacity([makeItem()], -1)).toThrow(
      "Max total units cannot be negative",
    );
  });

  it("returns true for an empty list", () => {
    expect(validatePickBatchCapacity([], 0)).toBe(true);
  });

  it("returns true when total units are below the capacity", () => {
    const items = [makeItem({ quantity: 3 }), makeItem({ quantity: 4 })];
    expect(validatePickBatchCapacity(items, 10)).toBe(true);
  });

  it("returns true when total units exactly equal the capacity", () => {
    const items = [makeItem({ quantity: 3 }), makeItem({ quantity: 7 })];
    expect(validatePickBatchCapacity(items, 10)).toBe(true);
  });

  it("returns false when total units exceed the capacity by one", () => {
    const items = [makeItem({ quantity: 3 }), makeItem({ quantity: 8 })];
    expect(validatePickBatchCapacity(items, 10)).toBe(false);
  });

  it("returns true when capacity is zero and all quantities are zero", () => {
    expect(validatePickBatchCapacity([makeItem({ quantity: 0 })], 0)).toBe(true);
  });

  it("returns false when capacity is zero and any units are picked", () => {
    expect(validatePickBatchCapacity([makeItem({ quantity: 1 })], 0)).toBe(false);
  });
});
