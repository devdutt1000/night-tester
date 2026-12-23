import { describe, it, expect } from "vitest";
import {
  splitItemsIntoMultipleBoxes,
  validateMultiBoxPacking,
} from "../src/warehouse-packing-multibox.js";
import type { WarehouseItem, PackingBox } from "../src/warehouse-types.js";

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

function box(overrides: Partial<PackingBox> = {}): PackingBox {
  return {
    boxId: "BOX-1",
    name: "Medium",
    lengthCm: 100,
    widthCm: 100,
    heightCm: 100,
    maxWeightKg: 10,
    cost: 2.5,
    ...overrides,
  };
}

// Maps each box to its [sku, quantity] pairs for compact assertions.
function pairs(boxes: WarehouseItem[][]): [string, number][][] {
  return boxes.map((b) => b.map((i) => [i.sku, i.quantity] as [string, number]));
}

describe("splitItemsIntoMultipleBoxes", () => {
  it("throws when items is null or undefined", () => {
    expect(() =>
      splitItemsIntoMultipleBoxes(null as unknown as WarehouseItem[], box()),
    ).toThrow("Items and box required");
    expect(() =>
      splitItemsIntoMultipleBoxes(undefined as unknown as WarehouseItem[], box()),
    ).toThrow("Items and box required");
  });

  it("throws when box is null or undefined", () => {
    expect(() =>
      splitItemsIntoMultipleBoxes([item()], null as unknown as PackingBox),
    ).toThrow("Items and box required");
    expect(() =>
      splitItemsIntoMultipleBoxes([item()], undefined as unknown as PackingBox),
    ).toThrow("Items and box required");
  });

  it("returns an empty list of boxes for an empty items array", () => {
    expect(splitItemsIntoMultipleBoxes([], box())).toEqual([]);
  });

  it("packs everything into one box when total weight equals capacity exactly", () => {
    const boxes = splitItemsIntoMultipleBoxes([item({ sku: "A", weightKg: 2, quantity: 5 })], box());
    expect(pairs(boxes)).toEqual([[["A", 5]]]);
  });

  it("starts a new box once the current box cannot take another unit", () => {
    // Capacity 10kg, unit 3kg, qty 5: box1 takes 3 units (9kg), box2 takes 2 units (6kg).
    const boxes = splitItemsIntoMultipleBoxes([item({ sku: "A", weightKg: 3, quantity: 5 })], box());
    expect(pairs(boxes)).toEqual([[["A", 3]], [["A", 2]]]);
  });

  it("splits a single item across several boxes without exceeding capacity", () => {
    // Unit 4kg, qty 5, capacity 10kg: 2 + 2 + 1 units.
    const boxes = splitItemsIntoMultipleBoxes([item({ sku: "A", weightKg: 4, quantity: 5 })], box());
    expect(pairs(boxes)).toEqual([[["A", 2]], [["A", 2]], [["A", 1]]]);
    for (const b of boxes) {
      const total = b.reduce((s, i) => s + i.weightKg * i.quantity, 0);
      expect(total).toBeLessThanOrEqual(10);
    }
    const totalQty = boxes.flat().reduce((s, i) => s + i.quantity, 0);
    expect(totalQty).toBe(5);
  });

  it("opens a new box when the next item's unit would overflow the current one", () => {
    // A: 2 units x 4kg = 8kg. B (3kg) cannot fit after 8kg, so it starts box 2.
    const boxes = splitItemsIntoMultipleBoxes(
      [
        item({ sku: "A", weightKg: 4, quantity: 2 }),
        item({ sku: "B", weightKg: 3, quantity: 2 }),
      ],
      box(),
    );
    expect(pairs(boxes)).toEqual([[["A", 2]], [["B", 2]]]);
  });

  it("keeps multiple items in the same box while they fit", () => {
    const boxes = splitItemsIntoMultipleBoxes(
      [
        item({ sku: "A", weightKg: 2, quantity: 2 }),
        item({ sku: "B", weightKg: 3, quantity: 1 }),
      ],
      box(),
    );
    expect(pairs(boxes)).toEqual([[["A", 2], ["B", 1]]]);
  });

  it("treats zero-weight items as fitting without changing box weight", () => {
    // A fills 8kg; zero-weight B units keep fitting in the same box.
    const boxes = splitItemsIntoMultipleBoxes(
      [
        item({ sku: "A", weightKg: 4, quantity: 2 }),
        item({ sku: "B", weightKg: 0, quantity: 3 }),
      ],
      box(),
    );
    expect(boxes.length).toBe(1);
    expect(pairs(boxes)).toEqual([[["A", 2], ["B", 2], ["B", 1]]]);
    const total = boxes[0].reduce((s, i) => s + i.weightKg * i.quantity, 0);
    expect(total).toBe(8);
  });

  it("returns a single zero-weight item in one box", () => {
    const boxes = splitItemsIntoMultipleBoxes([item({ sku: "Z", weightKg: 0, quantity: 3 })], box());
    expect(pairs(boxes)).toEqual([[["Z", 3]]]);
  });

  it("places an oversized unit alone in its own box rather than dropping it", () => {
    // Unit 15kg exceeds the 10kg capacity; each unit is forced into its own box.
    const boxes = splitItemsIntoMultipleBoxes([item({ sku: "H", weightKg: 15, quantity: 2 })], box());
    expect(pairs(boxes)).toEqual([[["H", 1]], [["H", 1]]]);
  });

  it("returns items with the original fields preserved apart from quantity", () => {
    const source = item({ sku: "F", weightKg: 2, quantity: 4, isFragile: true, zone: "C" });
    const boxes = splitItemsIntoMultipleBoxes([source], box());
    expect(boxes[0][0]).toEqual({ ...source, quantity: 4 });
  });

  it("does not mutate the input items", () => {
    const source = item({ sku: "A", weightKg: 3, quantity: 5 });
    splitItemsIntoMultipleBoxes([source], box());
    expect(source.quantity).toBe(5);
  });

  it("skips items with zero or negative quantity", () => {
    const boxes = splitItemsIntoMultipleBoxes(
      [
        item({ sku: "NONE", weightKg: 1, quantity: 0 }),
        item({ sku: "NEG", weightKg: 1, quantity: -2 }),
      ],
      box(),
    );
    expect(boxes).toEqual([]);
  });
});

describe("validateMultiBoxPacking", () => {
  it("throws when boxes is null or undefined", () => {
    expect(() =>
      validateMultiBoxPacking(null as unknown as WarehouseItem[][], box()),
    ).toThrow("Boxes and target box required");
    expect(() =>
      validateMultiBoxPacking(undefined as unknown as WarehouseItem[][], box()),
    ).toThrow("Boxes and target box required");
  });

  it("throws when target box is null or undefined", () => {
    expect(() =>
      validateMultiBoxPacking([[item()]], null as unknown as PackingBox),
    ).toThrow("Boxes and target box required");
    expect(() =>
      validateMultiBoxPacking([[item()]], undefined as unknown as PackingBox),
    ).toThrow("Boxes and target box required");
  });

  it("returns true for an empty list of boxes", () => {
    expect(validateMultiBoxPacking([], box())).toBe(true);
  });

  it("returns true for an empty inner box", () => {
    expect(validateMultiBoxPacking([[]], box())).toBe(true);
  });

  it("returns true when a box weight equals capacity exactly", () => {
    const boxes = [[item({ weightKg: 5, quantity: 2 })]];
    expect(validateMultiBoxPacking(boxes, box({ maxWeightKg: 10 }))).toBe(true);
  });

  it("returns false when a box is one unit over capacity", () => {
    const boxes = [[item({ weightKg: 5, quantity: 2 }), item({ weightKg: 0.5, quantity: 1 })]];
    expect(validateMultiBoxPacking(boxes, box({ maxWeightKg: 10 }))).toBe(false);
  });

  it("returns false when any box in the list is overweight", () => {
    const boxes = [
      [item({ weightKg: 2, quantity: 2 })],
      [item({ weightKg: 6, quantity: 2 })],
    ];
    expect(validateMultiBoxPacking(boxes, box({ maxWeightKg: 10 }))).toBe(false);
  });

  it("counts quantity when computing box weight", () => {
    // 3kg x 4 units = 12kg, over the 10kg limit even though one unit is 3kg.
    const boxes = [[item({ weightKg: 3, quantity: 4 })]];
    expect(validateMultiBoxPacking(boxes, box({ maxWeightKg: 10 }))).toBe(false);
  });

  it("accepts the output of splitItemsIntoMultipleBoxes for the same box", () => {
    const target = box({ maxWeightKg: 10 });
    const packed = splitItemsIntoMultipleBoxes(
      [
        item({ sku: "A", weightKg: 4, quantity: 5 }),
        item({ sku: "B", weightKg: 3, quantity: 4 }),
      ],
      target,
    );
    expect(validateMultiBoxPacking(packed, target)).toBe(true);
  });
});
