import { describe, it, expect } from "vitest";
import {
  calculateBinUtilization,
  categorizeBinLoad,
  consolidateBinRecommendation,
} from "../src/warehouse-bin-capacity.js";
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

describe("calculateBinUtilization", () => {
  it("throws when the bin is missing", () => {
    expect(() => calculateBinUtilization(null as unknown as BinLocation)).toThrow("Bin required");
  });

  it("throws when max weight is zero", () => {
    expect(() => calculateBinUtilization(makeBin({ maxWeightKg: 0 }))).toThrow(
      "Max weight must be greater than zero",
    );
  });

  it("throws when max weight is negative", () => {
    expect(() => calculateBinUtilization(makeBin({ maxWeightKg: -5 }))).toThrow(
      "Max weight must be greater than zero",
    );
  });

  it("returns 0 for an empty bin", () => {
    expect(calculateBinUtilization(makeBin({ currentWeightKg: 0 }))).toBe(0);
  });

  it("returns the ratio for a partially filled bin", () => {
    expect(calculateBinUtilization(makeBin({ currentWeightKg: 50 }))).toBe(0.5);
  });

  it("rounds the ratio to four decimal places", () => {
    expect(calculateBinUtilization(makeBin({ maxWeightKg: 3, currentWeightKg: 1 }))).toBe(0.3333);
    expect(calculateBinUtilization(makeBin({ maxWeightKg: 3, currentWeightKg: 2 }))).toBe(0.6667);
  });

  it("returns exactly 1 for a full bin", () => {
    expect(calculateBinUtilization(makeBin({ currentWeightKg: 100 }))).toBe(1);
  });

  it("caps utilization at 1 when the bin is overweight", () => {
    expect(calculateBinUtilization(makeBin({ currentWeightKg: 150 }))).toBe(1);
  });

  it("ignores the bin's zone and availability", () => {
    expect(
      calculateBinUtilization(makeBin({ currentWeightKg: 25, isAvailable: false, zone: "Z" })),
    ).toBe(0.25);
  });
});

describe("categorizeBinLoad", () => {
  it("throws when the bin is missing", () => {
    expect(() => categorizeBinLoad(null as unknown as BinLocation)).toThrow("Bin required");
  });

  it("propagates the max weight error", () => {
    expect(() => categorizeBinLoad(makeBin({ maxWeightKg: 0 }))).toThrow(
      "Max weight must be greater than zero",
    );
  });

  it("returns 'empty' when utilization is zero", () => {
    expect(categorizeBinLoad(makeBin({ currentWeightKg: 0 }))).toBe("empty");
  });

  it("returns 'empty' when the rounded utilization is zero", () => {
    expect(categorizeBinLoad(makeBin({ currentWeightKg: 0.00001 }))).toBe("empty");
  });

  it("returns 'optimal' for a light load", () => {
    expect(categorizeBinLoad(makeBin({ currentWeightKg: 10 }))).toBe("optimal");
  });

  it("returns 'optimal' at exactly 85% utilization", () => {
    expect(categorizeBinLoad(makeBin({ currentWeightKg: 85 }))).toBe("optimal");
  });

  it("returns 'heavy' just above 85% utilization", () => {
    expect(categorizeBinLoad(makeBin({ currentWeightKg: 86 }))).toBe("heavy");
  });

  it("returns 'heavy' for a full bin, since utilization is capped at 1", () => {
    expect(categorizeBinLoad(makeBin({ currentWeightKg: 100 }))).toBe("heavy");
  });

  it("never returns 'overloaded' for an overweight bin, since utilization is capped at 1", () => {
    expect(categorizeBinLoad(makeBin({ currentWeightKg: 500 }))).toBe("heavy");
  });
});

describe("consolidateBinRecommendation", () => {
  it("throws when the bins list is missing", () => {
    expect(() => consolidateBinRecommendation(null as unknown as BinLocation[])).toThrow(
      "Bins list required",
    );
  });

  it("returns an empty list for no bins", () => {
    expect(consolidateBinRecommendation([])).toEqual([]);
  });

  it("returns no recommendation for an empty bin", () => {
    expect(consolidateBinRecommendation([makeBin({ currentWeightKg: 0 })])).toEqual([]);
  });

  it("recommends consolidation for an underutilized bin", () => {
    expect(
      consolidateBinRecommendation([makeBin({ binId: "bin-7", currentWeightKg: 10 })]),
    ).toEqual(["Bin bin-7 underutilized; consider consolidation"]);
  });

  it("does not recommend consolidation at exactly 20% utilization", () => {
    expect(consolidateBinRecommendation([makeBin({ currentWeightKg: 20 })])).toEqual([]);
  });

  it("returns no recommendation for a moderately used bin", () => {
    expect(consolidateBinRecommendation([makeBin({ currentWeightKg: 60 })])).toEqual([]);
  });

  it("flags an overloaded bin at exactly full capacity", () => {
    expect(
      consolidateBinRecommendation([makeBin({ binId: "bin-9", currentWeightKg: 100 })]),
    ).toEqual(["Bin bin-9 overloaded; immediate audit needed"]);
  });

  it("flags an overweight bin as overloaded", () => {
    expect(
      consolidateBinRecommendation([makeBin({ binId: "bin-9", currentWeightKg: 180 })]),
    ).toEqual(["Bin bin-9 overloaded; immediate audit needed"]);
  });

  it("keeps recommendations in input order across multiple bins", () => {
    const bins = [
      makeBin({ binId: "low", currentWeightKg: 5 }),
      makeBin({ binId: "mid", currentWeightKg: 50 }),
      makeBin({ binId: "full", currentWeightKg: 100 }),
      makeBin({ binId: "empty", currentWeightKg: 0 }),
    ];
    expect(consolidateBinRecommendation(bins)).toEqual([
      "Bin low underutilized; consider consolidation",
      "Bin full overloaded; immediate audit needed",
    ]);
  });

  it("propagates errors from an invalid bin in the list", () => {
    expect(() =>
      consolidateBinRecommendation([makeBin({ binId: "bad", maxWeightKg: 0 })]),
    ).toThrow("Max weight must be greater than zero");
  });
});
