import { describe, it, expect } from "vitest";
import {
  validateBinAllocation,
  calculateRemainingBinCapacity,
  findBestBinMatch,
  isBinOverloaded,
} from "../src/warehouse-bin-allocation.js";
import type { WarehouseItem, BinLocation } from "../src/warehouse-types.js";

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

describe("validateBinAllocation", () => {
  it("throws when the item is missing", () => {
    expect(() => validateBinAllocation(null as unknown as WarehouseItem, makeBin())).toThrow(
      "Item and bin must be provided",
    );
  });

  it("throws when the bin is missing", () => {
    expect(() => validateBinAllocation(makeItem(), undefined as unknown as BinLocation)).toThrow(
      "Item and bin must be provided",
    );
  });

  it("throws when the bin is unavailable", () => {
    expect(() => validateBinAllocation(makeItem(), makeBin({ isAvailable: false }))).toThrow(
      "Bin is marked unavailable",
    );
  });

  it("returns false when the item zone differs from the bin zone", () => {
    expect(validateBinAllocation(makeItem({ zone: "B" }), makeBin({ zone: "A" }))).toBe(false);
  });

  it("returns false when the item would exceed the bin weight limit", () => {
    const bin = makeBin({ maxWeightKg: 100, currentWeightKg: 95 });
    expect(validateBinAllocation(makeItem({ weightKg: 10 }), bin)).toBe(false);
  });

  it("returns true when the item exactly fills the remaining capacity", () => {
    const bin = makeBin({ maxWeightKg: 100, currentWeightKg: 90 });
    expect(validateBinAllocation(makeItem({ weightKg: 10 }), bin)).toBe(true);
  });

  it("returns true for a matching zone with ample capacity", () => {
    expect(validateBinAllocation(makeItem(), makeBin())).toBe(true);
  });

  it("checks availability before zone", () => {
    expect(() =>
      validateBinAllocation(makeItem({ zone: "B" }), makeBin({ zone: "A", isAvailable: false })),
    ).toThrow("Bin is marked unavailable");
  });
});

describe("calculateRemainingBinCapacity", () => {
  it("throws when the bin is missing", () => {
    expect(() => calculateRemainingBinCapacity(null as unknown as BinLocation, 5)).toThrow(
      "Bin required",
    );
  });

  it("throws when the item weight is negative", () => {
    expect(() => calculateRemainingBinCapacity(makeBin(), -1)).toThrow(
      "Item weight cannot be negative",
    );
  });

  it("throws when the item weight exceeds remaining capacity", () => {
    const bin = makeBin({ maxWeightKg: 100, currentWeightKg: 90 });
    expect(() => calculateRemainingBinCapacity(bin, 11)).toThrow("Bin capacity exceeded");
  });

  it("returns zero when the item exactly fills the remaining capacity", () => {
    const bin = makeBin({ maxWeightKg: 100, currentWeightKg: 90 });
    expect(calculateRemainingBinCapacity(bin, 10)).toBe(0);
  });

  it("returns the remaining capacity after the item weight", () => {
    const bin = makeBin({ maxWeightKg: 100, currentWeightKg: 30 });
    expect(calculateRemainingBinCapacity(bin, 20)).toBe(50);
  });

  it("returns the full free capacity for a zero-weight item", () => {
    const bin = makeBin({ maxWeightKg: 100, currentWeightKg: 40 });
    expect(calculateRemainingBinCapacity(bin, 0)).toBe(60);
  });

  it("checks the bin before the item weight", () => {
    expect(() => calculateRemainingBinCapacity(null as unknown as BinLocation, -5)).toThrow(
      "Bin required",
    );
  });
});

describe("findBestBinMatch", () => {
  it("throws when the bins list is empty", () => {
    expect(() => findBestBinMatch(makeItem(), [])).toThrow("Bins list cannot be empty");
  });

  it("throws when the bins list is missing", () => {
    expect(() => findBestBinMatch(makeItem(), null as unknown as BinLocation[])).toThrow(
      "Bins list cannot be empty",
    );
  });

  it("throws when no bin matches the zone", () => {
    expect(() => findBestBinMatch(makeItem({ zone: "Z" }), [makeBin({ zone: "A" })])).toThrow(
      "No suitable bin found matching constraints",
    );
  });

  it("throws when no bin has enough capacity", () => {
    const bins = [makeBin({ maxWeightKg: 10, currentWeightKg: 5 })];
    expect(() => findBestBinMatch(makeItem({ weightKg: 6 }), bins)).toThrow(
      "No suitable bin found matching constraints",
    );
  });

  it("throws when the only matching bin is unavailable", () => {
    const bins = [makeBin({ isAvailable: false })];
    expect(() => findBestBinMatch(makeItem(), bins)).toThrow(
      "No suitable bin found matching constraints",
    );
  });

  it("skips bins in other zones", () => {
    const bins = [
      makeBin({ binId: "other", zone: "B", maxWeightKg: 50, currentWeightKg: 0 }),
      makeBin({ binId: "match", zone: "A", maxWeightKg: 100, currentWeightKg: 0 }),
    ];
    expect(findBestBinMatch(makeItem({ zone: "A", weightKg: 10 }), bins)).toBe("match");
  });

  it("skips unavailable bins even when they would fit best", () => {
    const bins = [
      makeBin({ binId: "down", maxWeightKg: 20, currentWeightKg: 0, isAvailable: false }),
      makeBin({ binId: "up", maxWeightKg: 100, currentWeightKg: 0 }),
    ];
    expect(findBestBinMatch(makeItem({ weightKg: 10 }), bins)).toBe("up");
  });

  it("picks the bin with the tightest fit", () => {
    const bins = [
      makeBin({ binId: "big", maxWeightKg: 200, currentWeightKg: 0 }),
      makeBin({ binId: "snug", maxWeightKg: 30, currentWeightKg: 0 }),
      makeBin({ binId: "mid", maxWeightKg: 80, currentWeightKg: 0 }),
    ];
    expect(findBestBinMatch(makeItem({ weightKg: 25 }), bins)).toBe("snug");
  });

  it("accepts a bin that exactly fits the item", () => {
    const bins = [makeBin({ binId: "exact", maxWeightKg: 10, currentWeightKg: 0 })];
    expect(findBestBinMatch(makeItem({ weightKg: 10 }), bins)).toBe("exact");
  });

  it("accounts for current weight when measuring fit", () => {
    const bins = [
      makeBin({ binId: "loaded", maxWeightKg: 100, currentWeightKg: 80 }),
      makeBin({ binId: "empty", maxWeightKg: 50, currentWeightKg: 0 }),
    ];
    expect(findBestBinMatch(makeItem({ weightKg: 15 }), bins)).toBe("loaded");
  });

  it("keeps the first bin on a tie", () => {
    const bins = [
      makeBin({ binId: "first", maxWeightKg: 50, currentWeightKg: 0 }),
      makeBin({ binId: "second", maxWeightKg: 50, currentWeightKg: 0 }),
    ];
    expect(findBestBinMatch(makeItem({ weightKg: 10 }), bins)).toBe("first");
  });
});

describe("isBinOverloaded", () => {
  it("throws when the bin is missing", () => {
    expect(() => isBinOverloaded(null as unknown as BinLocation)).toThrow("Bin required");
  });

  it("throws when the max weight is negative", () => {
    expect(() => isBinOverloaded(makeBin({ maxWeightKg: -1 }))).toThrow(
      "Weights cannot be negative",
    );
  });

  it("throws when the current weight is negative", () => {
    expect(() => isBinOverloaded(makeBin({ currentWeightKg: -1 }))).toThrow(
      "Weights cannot be negative",
    );
  });

  it("returns true when current weight exceeds max weight", () => {
    expect(isBinOverloaded(makeBin({ maxWeightKg: 100, currentWeightKg: 101 }))).toBe(true);
  });

  it("returns false when current weight equals max weight", () => {
    expect(isBinOverloaded(makeBin({ maxWeightKg: 100, currentWeightKg: 100 }))).toBe(false);
  });

  it("returns false when current weight is below max weight", () => {
    expect(isBinOverloaded(makeBin({ maxWeightKg: 100, currentWeightKg: 40 }))).toBe(false);
  });
});
