import { describe, it, expect } from "vitest";
import {
  validateBinProximity,
  sortBinsByProximity,
  findOptimalShelf,
} from "../src/warehouse-bin-proximity.js";
import type { BinLocation } from "../src/warehouse-types.js";

function makeBin(overrides: Partial<BinLocation> = {}): BinLocation {
  return {
    binId: "bin-1",
    zone: "A",
    aisle: 1,
    rack: 1,
    shelf: 1,
    maxWeightKg: 100,
    currentWeightKg: 0,
    isAvailable: true,
    ...overrides,
  };
}

describe("validateBinProximity", () => {
  it("throws when the first bin is missing", () => {
    expect(() =>
      validateBinProximity(null as unknown as BinLocation, makeBin()),
    ).toThrow("Both bins must be provided");
  });

  it("throws when the second bin is missing", () => {
    expect(() =>
      validateBinProximity(makeBin(), undefined as unknown as BinLocation),
    ).toThrow("Both bins must be provided");
  });

  it("returns the large cross-zone penalty when zones differ", () => {
    expect(validateBinProximity(makeBin({ zone: "A" }), makeBin({ zone: "B" }))).toBe(1000);
  });

  it("returns the cross-zone penalty regardless of physical distance", () => {
    const a = makeBin({ zone: "A", aisle: 1, rack: 1, shelf: 1 });
    const b = makeBin({ zone: "B", aisle: 1, rack: 1, shelf: 1 });
    expect(validateBinProximity(a, b)).toBe(1000);
  });

  it("returns zero for identical locations in the same zone", () => {
    expect(validateBinProximity(makeBin(), makeBin())).toBe(0);
  });

  it("weights aisle differences by 10", () => {
    const a = makeBin({ aisle: 1 });
    const b = makeBin({ aisle: 4 });
    expect(validateBinProximity(a, b)).toBe(30);
  });

  it("weights rack differences by 5", () => {
    const a = makeBin({ rack: 2 });
    const b = makeBin({ rack: 5 });
    expect(validateBinProximity(a, b)).toBe(15);
  });

  it("weights shelf differences by 1", () => {
    const a = makeBin({ shelf: 1 });
    const b = makeBin({ shelf: 4 });
    expect(validateBinProximity(a, b)).toBe(3);
  });

  it("combines aisle, rack and shelf differences", () => {
    const a = makeBin({ aisle: 1, rack: 1, shelf: 1 });
    const b = makeBin({ aisle: 3, rack: 2, shelf: 5 });
    // aisle 2*10 + rack 1*5 + shelf 4*1 = 29
    expect(validateBinProximity(a, b)).toBe(29);
  });

  it("is symmetric in its arguments", () => {
    const a = makeBin({ aisle: 2, rack: 7, shelf: 3 });
    const b = makeBin({ aisle: 5, rack: 1, shelf: 9 });
    expect(validateBinProximity(a, b)).toBe(validateBinProximity(b, a));
  });

  it("uses absolute differences so order of coordinates does not matter", () => {
    const a = makeBin({ aisle: 10, rack: 10, shelf: 10 });
    const b = makeBin({ aisle: 9, rack: 8, shelf: 7 });
    // aisle 1*10 + rack 2*5 + shelf 3*1 = 23
    expect(validateBinProximity(a, b)).toBe(23);
  });
});

describe("sortBinsByProximity", () => {
  it("throws when the origin bin is missing", () => {
    expect(() =>
      sortBinsByProximity(null as unknown as BinLocation, [makeBin()]),
    ).toThrow("Origin bin and bins list required");
  });

  it("throws when the bins list is missing", () => {
    expect(() =>
      sortBinsByProximity(makeBin(), undefined as unknown as BinLocation[]),
    ).toThrow("Origin bin and bins list required");
  });

  it("returns an empty array for an empty bins list", () => {
    expect(sortBinsByProximity(makeBin(), [])).toEqual([]);
  });

  it("sorts bins from nearest to farthest from the origin", () => {
    const origin = makeBin({ binId: "origin", aisle: 1, rack: 1, shelf: 1 });
    const far = makeBin({ binId: "far", aisle: 5, rack: 1, shelf: 1 });
    const near = makeBin({ binId: "near", aisle: 2, rack: 1, shelf: 1 });
    const mid = makeBin({ binId: "mid", aisle: 3, rack: 1, shelf: 1 });
    const sorted = sortBinsByProximity(origin, [far, near, mid]);
    expect(sorted.map((b) => b.binId)).toEqual(["near", "mid", "far"]);
  });

  it("places cross-zone bins after same-zone bins", () => {
    const origin = makeBin({ binId: "origin", zone: "A", aisle: 9 });
    const otherZone = makeBin({ binId: "other", zone: "B", aisle: 1 });
    const sameZone = makeBin({ binId: "same", zone: "A", aisle: 8 });
    const sorted = sortBinsByProximity(origin, [otherZone, sameZone]);
    expect(sorted.map((b) => b.binId)).toEqual(["same", "other"]);
  });

  it("does not mutate the input array", () => {
    const origin = makeBin({ binId: "origin" });
    const bins = [
      makeBin({ binId: "far", aisle: 9 }),
      makeBin({ binId: "near", aisle: 2 }),
    ];
    const snapshot = bins.map((b) => b.binId);
    const sorted = sortBinsByProximity(origin, bins);
    expect(bins.map((b) => b.binId)).toEqual(snapshot);
    expect(sorted).not.toBe(bins);
  });

  it("returns a single bin unchanged", () => {
    const only = makeBin({ binId: "only" });
    const sorted = sortBinsByProximity(makeBin(), [only]);
    expect(sorted).toEqual([only]);
  });

  it("keeps input order for bins equidistant from the origin", () => {
    const origin = makeBin({ binId: "origin" });
    const bins = [
      makeBin({ binId: "first", aisle: 2 }),
      makeBin({ binId: "second", aisle: 2 }),
    ];
    const sorted = sortBinsByProximity(origin, bins);
    expect(sorted.map((b) => b.binId)).toEqual(["first", "second"]);
  });
});

describe("findOptimalShelf", () => {
  it("throws when the bins list is missing", () => {
    expect(() => findOptimalShelf(undefined as unknown as BinLocation[], 1)).toThrow(
      "Bins required",
    );
  });

  it("throws when the target shelf is negative", () => {
    expect(() => findOptimalShelf([makeBin()], -1)).toThrow(
      "Shelf number cannot be negative",
    );
  });

  it("accepts shelf zero as a valid target", () => {
    const bins = [makeBin({ binId: "ground", shelf: 0 })];
    expect(findOptimalShelf(bins, 0).map((b) => b.binId)).toEqual(["ground"]);
  });

  it("returns an empty array for an empty bins list", () => {
    expect(findOptimalShelf([], 1)).toEqual([]);
  });

  it("returns only available bins on the target shelf", () => {
    const bins = [
      makeBin({ binId: "match", shelf: 2, isAvailable: true }),
      makeBin({ binId: "wrong-shelf", shelf: 3, isAvailable: true }),
      makeBin({ binId: "unavailable", shelf: 2, isAvailable: false }),
    ];
    expect(findOptimalShelf(bins, 2).map((b) => b.binId)).toEqual(["match"]);
  });

  it("returns an empty array when no bin is on the target shelf", () => {
    const bins = [makeBin({ shelf: 1 }), makeBin({ shelf: 4 })];
    expect(findOptimalShelf(bins, 2)).toEqual([]);
  });

  it("ignores zone and aisle when filtering by shelf", () => {
    const bins = [
      makeBin({ binId: "a", zone: "A", aisle: 1, shelf: 5 }),
      makeBin({ binId: "b", zone: "B", aisle: 7, shelf: 5 }),
    ];
    expect(findOptimalShelf(bins, 5).map((b) => b.binId)).toEqual(["a", "b"]);
  });

  it("preserves the input order of matching bins", () => {
    const bins = [
      makeBin({ binId: "third", shelf: 3, aisle: 3 }),
      makeBin({ binId: "first", shelf: 3, aisle: 1 }),
      makeBin({ binId: "second", shelf: 3, aisle: 2 }),
    ];
    expect(findOptimalShelf(bins, 3).map((b) => b.binId)).toEqual([
      "third",
      "first",
      "second",
    ]);
  });
});
