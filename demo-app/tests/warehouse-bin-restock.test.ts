import { describe, it, expect } from "vitest";
import {
  validateBinRestockEligibility,
  calculateRestockPriority,
  filterRestockBins,
} from "../src/warehouse-bin-restock.js";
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

describe("validateBinRestockEligibility", () => {
  it("throws when the bin is missing", () => {
    expect(() => validateBinRestockEligibility(null as unknown as BinLocation, 5)).toThrow(
      "Bin required",
    );
  });

  it("throws when incoming weight is zero", () => {
    expect(() => validateBinRestockEligibility(makeBin(), 0)).toThrow(
      "Incoming weight must be positive",
    );
  });

  it("throws when incoming weight is negative", () => {
    expect(() => validateBinRestockEligibility(makeBin(), -1)).toThrow(
      "Incoming weight must be positive",
    );
  });

  it("checks the bin before the weight", () => {
    expect(() => validateBinRestockEligibility(null as unknown as BinLocation, 0)).toThrow(
      "Bin required",
    );
  });

  it("returns false for an unavailable bin even when it has room", () => {
    expect(validateBinRestockEligibility(makeBin({ isAvailable: false }), 10)).toBe(false);
  });

  it("still validates the weight before availability", () => {
    expect(() =>
      validateBinRestockEligibility(makeBin({ isAvailable: false }), 0),
    ).toThrow("Incoming weight must be positive");
  });

  it("returns true when the incoming weight fits", () => {
    expect(validateBinRestockEligibility(makeBin({ currentWeightKg: 10 }), 20)).toBe(true);
  });

  it("returns true when the incoming weight exactly fills the bin", () => {
    expect(validateBinRestockEligibility(makeBin({ currentWeightKg: 90 }), 10)).toBe(true);
  });

  it("returns false when the incoming weight would exceed capacity", () => {
    expect(validateBinRestockEligibility(makeBin({ currentWeightKg: 90 }), 10.5)).toBe(false);
  });

  it("returns false for an empty bin when the incoming weight exceeds max weight", () => {
    expect(validateBinRestockEligibility(makeBin({ currentWeightKg: 0 }), 101)).toBe(false);
  });

  it("returns false for an already overweight bin", () => {
    expect(validateBinRestockEligibility(makeBin({ currentWeightKg: 150 }), 1)).toBe(false);
  });
});

describe("calculateRestockPriority", () => {
  it("throws when the bin is missing", () => {
    expect(() => calculateRestockPriority(null as unknown as BinLocation)).toThrow("Bin required");
  });

  it("returns 0 for a bin at exactly 90% utilization", () => {
    expect(calculateRestockPriority(makeBin({ currentWeightKg: 90 }))).toBe(0);
  });

  it("returns 0 for a full bin", () => {
    expect(calculateRestockPriority(makeBin({ currentWeightKg: 100 }))).toBe(0);
  });

  it("returns 0 for an overweight bin", () => {
    expect(calculateRestockPriority(makeBin({ currentWeightKg: 200 }))).toBe(0);
  });

  it("returns 10 for a bin at exactly 10% utilization", () => {
    expect(calculateRestockPriority(makeBin({ currentWeightKg: 10 }))).toBe(10);
  });

  it("returns 10 for an empty bin", () => {
    expect(calculateRestockPriority(makeBin({ currentWeightKg: 0 }))).toBe(10);
  });

  it("returns 1 for an 85% utilized bin", () => {
    expect(calculateRestockPriority(makeBin({ currentWeightKg: 85 }))).toBe(1);
  });

  it("returns 3 for a half-full bin, rounding 2.5 up", () => {
    expect(calculateRestockPriority(makeBin({ currentWeightKg: 50 }))).toBe(3);
  });

  it("returns 4 for a 20% utilized bin", () => {
    expect(calculateRestockPriority(makeBin({ currentWeightKg: 20 }))).toBe(4);
  });

  it("treats a zero max weight as full, giving priority 0", () => {
    expect(calculateRestockPriority(makeBin({ maxWeightKg: 0, currentWeightKg: 0 }))).toBe(0);
  });

  it("treats a negative max weight as full, giving priority 0", () => {
    expect(calculateRestockPriority(makeBin({ maxWeightKg: -5, currentWeightKg: 1 }))).toBe(0);
  });
});

describe("filterRestockBins", () => {
  it("throws when the bins list is missing", () => {
    expect(() => filterRestockBins(null as unknown as BinLocation[])).toThrow(
      "Bins list required",
    );
  });

  it("returns an empty list for no bins", () => {
    expect(filterRestockBins([])).toEqual([]);
  });

  it("keeps an available bin below 30% utilization", () => {
    const bin = makeBin({ binId: "low", currentWeightKg: 10 });
    expect(filterRestockBins([bin])).toEqual([bin]);
  });

  it("excludes a bin at exactly 30% utilization", () => {
    expect(filterRestockBins([makeBin({ currentWeightKg: 30 })])).toEqual([]);
  });

  it("keeps a bin just under 30% utilization", () => {
    const bin = makeBin({ currentWeightKg: 29 });
    expect(filterRestockBins([bin])).toEqual([bin]);
  });

  it("excludes unavailable bins even when they are nearly empty", () => {
    expect(filterRestockBins([makeBin({ isAvailable: false, currentWeightKg: 0 })])).toEqual([]);
  });

  it("excludes a zero-capacity bin, whose utilization is not below 30%", () => {
    expect(filterRestockBins([makeBin({ maxWeightKg: 0, currentWeightKg: 0 })])).toEqual([]);
  });

  it("preserves input order and drops non-matching bins", () => {
    const bins = [
      makeBin({ binId: "a", currentWeightKg: 5 }),
      makeBin({ binId: "b", currentWeightKg: 50 }),
      makeBin({ binId: "c", currentWeightKg: 10, isAvailable: false }),
      makeBin({ binId: "d", currentWeightKg: 20 }),
    ];
    expect(filterRestockBins(bins).map(b => b.binId)).toEqual(["a", "d"]);
  });

  it("returns a new array and does not mutate the input", () => {
    const bins = [makeBin({ binId: "a", currentWeightKg: 5 }), makeBin({ binId: "b", currentWeightKg: 90 })];
    const snapshot = bins.map(b => b.binId);
    const result = filterRestockBins(bins);
    expect(result).not.toBe(bins);
    expect(bins.map(b => b.binId)).toEqual(snapshot);
  });
});
