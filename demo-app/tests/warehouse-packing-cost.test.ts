import { describe, it, expect } from "vitest";
import {
  calculateTotalPackingCost,
  findCheapestBox,
  filterBoxesByMaxCost,
} from "../src/warehouse-packing-cost.js";
import type { PackingBox } from "../src/warehouse-types.js";

function makeBox(overrides: Partial<PackingBox> = {}): PackingBox {
  return {
    boxId: "box-1",
    name: "Small Box",
    lengthCm: 20,
    widthCm: 15,
    heightCm: 10,
    maxWeightKg: 5,
    cost: 1.5,
    ...overrides,
  };
}

describe("calculateTotalPackingCost", () => {
  it("throws when the boxes list is null", () => {
    expect(() =>
      calculateTotalPackingCost(null as unknown as PackingBox[])
    ).toThrow("Boxes list required");
  });

  it("throws when the boxes list is undefined", () => {
    expect(() =>
      calculateTotalPackingCost(undefined as unknown as PackingBox[])
    ).toThrow("Boxes list required");
  });

  it("returns 0 for an empty list", () => {
    expect(calculateTotalPackingCost([])).toBe(0);
  });

  it("returns the cost of a single box", () => {
    expect(calculateTotalPackingCost([makeBox({ cost: 2.25 })])).toBe(2.25);
  });

  it("sums the costs of multiple boxes", () => {
    const boxes = [
      makeBox({ boxId: "a", cost: 1.5 }),
      makeBox({ boxId: "b", cost: 2.25 }),
      makeBox({ boxId: "c", cost: 4 }),
    ];
    expect(calculateTotalPackingCost(boxes)).toBe(7.75);
  });

  it("accepts a zero-cost box", () => {
    expect(
      calculateTotalPackingCost([makeBox({ cost: 0 }), makeBox({ cost: 3 })])
    ).toBe(3);
  });

  it("throws when a box has a negative cost", () => {
    expect(() =>
      calculateTotalPackingCost([makeBox({ cost: -0.01 })])
    ).toThrow("Box cost cannot be negative");
  });

  it("throws when a negative-cost box follows valid boxes", () => {
    const boxes = [makeBox({ cost: 1 }), makeBox({ cost: -5 })];
    expect(() => calculateTotalPackingCost(boxes)).toThrow(
      "Box cost cannot be negative"
    );
  });

  it("rounds the total to two decimal places", () => {
    expect(
      calculateTotalPackingCost([makeBox({ cost: 10.004 })])
    ).toBe(10);
    expect(
      calculateTotalPackingCost([makeBox({ cost: 10.006 })])
    ).toBe(10.01);
  });

  it("does not modify the input boxes", () => {
    const boxes = [makeBox({ cost: 1.25 }), makeBox({ cost: 2.5 })];
    const snapshot = JSON.parse(JSON.stringify(boxes));
    calculateTotalPackingCost(boxes);
    expect(boxes).toEqual(snapshot);
  });
});

describe("findCheapestBox", () => {
  it("throws when the list is null", () => {
    expect(() =>
      findCheapestBox(null as unknown as PackingBox[])
    ).toThrow("Available boxes list cannot be empty");
  });

  it("throws when the list is undefined", () => {
    expect(() =>
      findCheapestBox(undefined as unknown as PackingBox[])
    ).toThrow("Available boxes list cannot be empty");
  });

  it("throws when the list is empty", () => {
    expect(() => findCheapestBox([])).toThrow(
      "Available boxes list cannot be empty"
    );
  });

  it("returns the only box when the list has one entry", () => {
    const box = makeBox({ boxId: "only" });
    expect(findCheapestBox([box])).toBe(box);
  });

  it("returns the box with the lowest cost", () => {
    const boxes = [
      makeBox({ boxId: "mid", cost: 3 }),
      makeBox({ boxId: "cheap", cost: 1 }),
      makeBox({ boxId: "pricey", cost: 9 }),
    ];
    expect(findCheapestBox(boxes).boxId).toBe("cheap");
  });

  it("finds the cheapest box when it is the last entry", () => {
    const boxes = [
      makeBox({ boxId: "a", cost: 5 }),
      makeBox({ boxId: "b", cost: 4 }),
      makeBox({ boxId: "c", cost: 0.5 }),
    ];
    expect(findCheapestBox(boxes).boxId).toBe("c");
  });

  it("returns the first of several boxes tied for lowest cost", () => {
    const boxes = [
      makeBox({ boxId: "first", cost: 2 }),
      makeBox({ boxId: "second", cost: 2 }),
    ];
    expect(findCheapestBox(boxes).boxId).toBe("first");
  });

  it("returns a zero-cost box over positive-cost boxes", () => {
    const boxes = [makeBox({ boxId: "paid", cost: 1 }), makeBox({ boxId: "free", cost: 0 })];
    expect(findCheapestBox(boxes).boxId).toBe("free");
  });

  it("does not modify the input array", () => {
    const boxes = [makeBox({ boxId: "a", cost: 3 }), makeBox({ boxId: "b", cost: 1 })];
    const ids = boxes.map((b) => b.boxId);
    findCheapestBox(boxes);
    expect(boxes.map((b) => b.boxId)).toEqual(ids);
  });
});

describe("filterBoxesByMaxCost", () => {
  it("throws when the list is null", () => {
    expect(() =>
      filterBoxesByMaxCost(null as unknown as PackingBox[], 5)
    ).toThrow("Available boxes required");
  });

  it("throws when the list is undefined", () => {
    expect(() =>
      filterBoxesByMaxCost(undefined as unknown as PackingBox[], 5)
    ).toThrow("Available boxes required");
  });

  it("throws when maxCost is negative", () => {
    expect(() => filterBoxesByMaxCost([makeBox()], -1)).toThrow(
      "Max cost cannot be negative"
    );
  });

  it("returns an empty array for an empty list", () => {
    expect(filterBoxesByMaxCost([], 10)).toEqual([]);
  });

  it("keeps boxes whose cost is at or below maxCost", () => {
    const boxes = [
      makeBox({ boxId: "under", cost: 2 }),
      makeBox({ boxId: "equal", cost: 5 }),
      makeBox({ boxId: "over", cost: 6 }),
    ];
    const result = filterBoxesByMaxCost(boxes, 5);
    expect(result.map((b) => b.boxId)).toEqual(["under", "equal"]);
  });

  it("returns an empty array when no box is affordable", () => {
    const boxes = [makeBox({ cost: 3 }), makeBox({ cost: 4 })];
    expect(filterBoxesByMaxCost(boxes, 2)).toEqual([]);
  });

  it("keeps all boxes when maxCost exceeds every cost", () => {
    const boxes = [makeBox({ boxId: "a", cost: 1 }), makeBox({ boxId: "b", cost: 2 })];
    expect(filterBoxesByMaxCost(boxes, 100).map((b) => b.boxId)).toEqual(["a", "b"]);
  });

  it("keeps zero-cost boxes when maxCost is 0", () => {
    const boxes = [makeBox({ boxId: "free", cost: 0 }), makeBox({ boxId: "paid", cost: 0.01 })];
    expect(filterBoxesByMaxCost(boxes, 0).map((b) => b.boxId)).toEqual(["free"]);
  });

  it("returns a new array and leaves the input unchanged", () => {
    const boxes = [makeBox({ boxId: "a", cost: 1 }), makeBox({ boxId: "b", cost: 9 })];
    const result = filterBoxesByMaxCost(boxes, 5);
    expect(result).not.toBe(boxes);
    expect(boxes).toHaveLength(2);
  });
});
