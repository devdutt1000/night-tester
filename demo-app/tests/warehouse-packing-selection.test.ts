import { describe, it, expect } from "vitest";
import {
  selectOptimalPackingBox,
  validateBoxWeightCapacity,
  calculateBoxUtilizationRatio,
} from "../src/warehouse-packing-selection.js";
import type { PackingBox, WarehouseItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "SKU-1",
    quantity: 1,
    weightKg: 1,
    volumeCubicMeters: 0.001,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

// Default box is 10x10x10 cm = 0.001 m3.
function makeBox(overrides: Partial<PackingBox> = {}): PackingBox {
  return {
    boxId: "box-1",
    name: "Small Box",
    lengthCm: 10,
    widthCm: 10,
    heightCm: 10,
    maxWeightKg: 10,
    cost: 1,
    ...overrides,
  };
}

describe("selectOptimalPackingBox", () => {
  it("throws when the items list is null", () => {
    expect(() =>
      selectOptimalPackingBox(null as unknown as WarehouseItem[], [makeBox()])
    ).toThrow("Items list cannot be empty");
  });

  it("throws when the items list is empty", () => {
    expect(() => selectOptimalPackingBox([], [makeBox()])).toThrow(
      "Items list cannot be empty"
    );
  });

  it("throws when the boxes list is null", () => {
    expect(() =>
      selectOptimalPackingBox([makeItem()], null as unknown as PackingBox[])
    ).toThrow("Available boxes list cannot be empty");
  });

  it("throws when the boxes list is empty", () => {
    expect(() => selectOptimalPackingBox([makeItem()], [])).toThrow(
      "Available boxes list cannot be empty"
    );
  });

  it("checks the items list before the boxes list", () => {
    expect(() => selectOptimalPackingBox([], [])).toThrow(
      "Items list cannot be empty"
    );
  });

  it("throws when an item has a negative weight", () => {
    expect(() =>
      selectOptimalPackingBox([makeItem({ weightKg: -1 })], [makeBox()])
    ).toThrow("Item weight and volume cannot be negative");
  });

  it("throws when an item has a negative volume", () => {
    expect(() =>
      selectOptimalPackingBox(
        [makeItem({ volumeCubicMeters: -0.001 })],
        [makeBox()]
      )
    ).toThrow("Item weight and volume cannot be negative");
  });

  it("accepts zero weight and zero volume items", () => {
    const box = makeBox({ boxId: "zero" });
    const result = selectOptimalPackingBox(
      [makeItem({ weightKg: 0, volumeCubicMeters: 0 })],
      [box]
    );
    expect(result).toBe(box);
  });

  it("returns the cheapest box that fits, even when listed last", () => {
    const tooLight = makeBox({ boxId: "light", cost: 2, maxWeightKg: 3 });
    const tooSmall = makeBox({ boxId: "small", cost: 5, maxWeightKg: 10 });
    const fits = makeBox({
      boxId: "fits",
      cost: 3,
      maxWeightKg: 10,
      lengthCm: 20,
      widthCm: 20,
      heightCm: 25,
    });
    // Totals: weight 4 kg, volume 0.002 m3.
    const items = [makeItem({ weightKg: 2, quantity: 2, volumeCubicMeters: 0.001 })];
    const result = selectOptimalPackingBox(items, [tooSmall, tooLight, fits]);
    expect(result.boxId).toBe("fits");
  });

  it("returns the first fitting box in input order when costs tie", () => {
    const first = makeBox({ boxId: "first", cost: 2 });
    const second = makeBox({ boxId: "second", cost: 2 });
    const result = selectOptimalPackingBox([makeItem()], [first, second]);
    expect(result.boxId).toBe("first");
  });

  it("does not mutate the input boxes array", () => {
    const expensive = makeBox({ boxId: "expensive", cost: 9 });
    const cheap = makeBox({ boxId: "cheap", cost: 1 });
    const boxes = [expensive, cheap];
    selectOptimalPackingBox([makeItem()], boxes);
    expect(boxes.map((b) => b.boxId)).toEqual(["expensive", "cheap"]);
  });

  it("accepts a box whose weight limit equals the total weight", () => {
    const box = makeBox({ maxWeightKg: 5 });
    const result = selectOptimalPackingBox(
      [makeItem({ weightKg: 5, quantity: 1 })],
      [box]
    );
    expect(result).toBe(box);
  });

  it("accepts a box whose volume equals the total volume", () => {
    const box = makeBox({ lengthCm: 10, widthCm: 10, heightCm: 10 });
    const result = selectOptimalPackingBox(
      [makeItem({ volumeCubicMeters: 0.001, quantity: 1 })],
      [box]
    );
    expect(result).toBe(box);
  });

  it("multiplies item weight by quantity", () => {
    // Total 6 kg and 0.006 m3; the 20x20x20 cm box (0.008 m3) fits volume,
    // so only the weight limit decides the outcome.
    const item = makeItem({ weightKg: 1, quantity: 6 });
    const big = { lengthCm: 20, widthCm: 20, heightCm: 20 };
    expect(() =>
      selectOptimalPackingBox([item], [makeBox({ ...big, maxWeightKg: 5 })])
    ).toThrow("No suitable packing box found for total weight and volume");
    const ok = makeBox({ ...big, boxId: "ok", maxWeightKg: 6 });
    expect(selectOptimalPackingBox([item], [ok])).toBe(ok);
  });

  it("sums weight and volume across multiple items", () => {
    const items = [
      makeItem({ sku: "a", weightKg: 2, quantity: 2, volumeCubicMeters: 0.001 }),
      makeItem({ sku: "b", weightKg: 3, quantity: 1, volumeCubicMeters: 0.002 }),
    ];
    // Totals: 7 kg, 0.004 m3. A 6 kg box must not fit.
    expect(() =>
      selectOptimalPackingBox(items, [makeBox({ maxWeightKg: 6, lengthCm: 20, widthCm: 20, heightCm: 10 })])
    ).toThrow("No suitable packing box found for total weight and volume");
  });

  it("throws when no box has enough weight capacity", () => {
    expect(() =>
      selectOptimalPackingBox(
        [makeItem({ weightKg: 20 })],
        [makeBox({ maxWeightKg: 10 })]
      )
    ).toThrow("No suitable packing box found for total weight and volume");
  });

  it("throws when no box has enough volume", () => {
    expect(() =>
      selectOptimalPackingBox(
        [makeItem({ volumeCubicMeters: 0.01 })],
        [makeBox({ lengthCm: 10, widthCm: 10, heightCm: 10 })]
      )
    ).toThrow("No suitable packing box found for total weight and volume");
  });
});

describe("validateBoxWeightCapacity", () => {
  it("throws when the items list is null", () => {
    expect(() =>
      validateBoxWeightCapacity(null as unknown as WarehouseItem[], makeBox())
    ).toThrow("Items and box required");
  });

  it("throws when the box is null", () => {
    expect(() =>
      validateBoxWeightCapacity([makeItem()], null as unknown as PackingBox)
    ).toThrow("Items and box required");
  });

  it("returns true when total weight is under the limit", () => {
    expect(
      validateBoxWeightCapacity([makeItem({ weightKg: 2 })], makeBox({ maxWeightKg: 5 }))
    ).toBe(true);
  });

  it("returns true when total weight equals the limit", () => {
    expect(
      validateBoxWeightCapacity([makeItem({ weightKg: 5 })], makeBox({ maxWeightKg: 5 }))
    ).toBe(true);
  });

  it("returns false when total weight exceeds the limit", () => {
    expect(
      validateBoxWeightCapacity([makeItem({ weightKg: 5.5 })], makeBox({ maxWeightKg: 5 }))
    ).toBe(false);
  });

  it("multiplies weight by quantity", () => {
    expect(
      validateBoxWeightCapacity(
        [makeItem({ weightKg: 2, quantity: 3 })],
        makeBox({ maxWeightKg: 5 })
      )
    ).toBe(false);
  });

  it("sums weight across multiple items", () => {
    const items = [
      makeItem({ sku: "a", weightKg: 2, quantity: 2 }),
      makeItem({ sku: "b", weightKg: 1, quantity: 1 }),
    ];
    expect(validateBoxWeightCapacity(items, makeBox({ maxWeightKg: 5 }))).toBe(true);
    expect(validateBoxWeightCapacity(items, makeBox({ maxWeightKg: 4.9 }))).toBe(false);
  });

  it("returns true for an empty items list", () => {
    expect(validateBoxWeightCapacity([], makeBox({ maxWeightKg: 1 }))).toBe(true);
  });
});

describe("calculateBoxUtilizationRatio", () => {
  it("throws when the items list is null", () => {
    expect(() =>
      calculateBoxUtilizationRatio(null as unknown as WarehouseItem[], makeBox())
    ).toThrow("Items and box required");
  });

  it("throws when the box is null", () => {
    expect(() =>
      calculateBoxUtilizationRatio([makeItem()], null as unknown as PackingBox)
    ).toThrow("Items and box required");
  });

  it("throws when the box has zero volume", () => {
    expect(() =>
      calculateBoxUtilizationRatio([makeItem()], makeBox({ lengthCm: 0 }))
    ).toThrow("Box volume must be positive");
  });

  it("throws when the box has a negative dimension", () => {
    expect(() =>
      calculateBoxUtilizationRatio([makeItem()], makeBox({ lengthCm: -10 }))
    ).toThrow("Box volume must be positive");
  });

  it("returns 0 for an empty items list", () => {
    expect(calculateBoxUtilizationRatio([], makeBox())).toBe(0);
  });

  it("computes the fraction of box volume used", () => {
    // Items: 0.001 m3 total in a 0.002 m3 box.
    const item = makeItem({ volumeCubicMeters: 0.0005, quantity: 2 });
    const box = makeBox({ lengthCm: 10, widthCm: 10, heightCm: 20 });
    expect(calculateBoxUtilizationRatio([item], box)).toBe(0.5);
  });

  it("rounds the ratio to four decimal places", () => {
    // 0.01 / 0.027 = 0.370370... rounds to 0.3704.
    const item = makeItem({ volumeCubicMeters: 0.01 });
    const box = makeBox({ lengthCm: 30, widthCm: 30, heightCm: 30 });
    expect(calculateBoxUtilizationRatio([item], box)).toBe(0.3704);
  });

  it("caps the ratio at 1.0 when items exceed the box volume", () => {
    const item = makeItem({ volumeCubicMeters: 0.5, quantity: 4 });
    expect(calculateBoxUtilizationRatio([item], makeBox())).toBe(1);
  });

  it("returns 1 when items exactly fill the box", () => {
    const item = makeItem({ volumeCubicMeters: 0.001, quantity: 1 });
    expect(calculateBoxUtilizationRatio([item], makeBox())).toBe(1);
  });

  it("sums volume across multiple items with quantities", () => {
    const items = [
      makeItem({ sku: "a", volumeCubicMeters: 0.002, quantity: 2 }),
      makeItem({ sku: "b", volumeCubicMeters: 0.001, quantity: 1 }),
    ];
    // Total 0.005 m3 in a 0.01 m3 box.
    const box = makeBox({ lengthCm: 10, widthCm: 10, heightCm: 100 });
    expect(calculateBoxUtilizationRatio(items, box)).toBe(0.5);
  });
});
