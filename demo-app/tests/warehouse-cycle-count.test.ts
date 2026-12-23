import { describe, it, expect } from "vitest";
import {
  validateCycleCountEligibility,
  sortItemsByCycleCountPriority,
  calculateCycleCountWorkload,
} from "../src/warehouse-cycle-count.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "SKU-1",
    quantity: 0,
    weightKg: 1,
    volumeCubicMeters: 0.1,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateCycleCountEligibility", () => {
  it("throws when the item is missing", () => {
    expect(() => validateCycleCountEligibility(null as unknown as WarehouseItem, 10)).toThrow(
      "Item required",
    );
  });

  it("throws when days since last count is negative", () => {
    expect(() => validateCycleCountEligibility(makeItem(), -1)).toThrow(
      "Days since last count cannot be negative",
    );
  });

  it("checks the item before the day count", () => {
    expect(() => validateCycleCountEligibility(null as unknown as WarehouseItem, -1)).toThrow(
      "Item required",
    );
  });

  it("accepts zero days without throwing and returns false", () => {
    expect(validateCycleCountEligibility(makeItem(), 0)).toBe(false);
  });

  it("returns true for a fragile item at exactly 30 days", () => {
    expect(validateCycleCountEligibility(makeItem({ isFragile: true }), 30)).toBe(true);
  });

  it("returns false for a fragile item at 29 days", () => {
    expect(validateCycleCountEligibility(makeItem({ isFragile: true }), 29)).toBe(false);
  });

  it("returns false for a standard item at 30 days", () => {
    expect(validateCycleCountEligibility(makeItem(), 30)).toBe(false);
  });

  it("returns false for a standard item at 89 days", () => {
    expect(validateCycleCountEligibility(makeItem(), 89)).toBe(false);
  });

  it("returns true for a standard item at exactly 90 days", () => {
    expect(validateCycleCountEligibility(makeItem(), 90)).toBe(true);
  });

  it("returns true for a standard item well past 90 days", () => {
    expect(validateCycleCountEligibility(makeItem(), 365)).toBe(true);
  });

  it("returns true for a fragile item past 90 days", () => {
    expect(validateCycleCountEligibility(makeItem({ isFragile: true }), 120)).toBe(true);
  });
});

describe("sortItemsByCycleCountPriority", () => {
  it("throws when items are missing", () => {
    expect(() =>
      sortItemsByCycleCountPriority(null as unknown as WarehouseItem[], {}),
    ).toThrow("Items and days map required");
  });

  it("throws when the days map is missing", () => {
    expect(() =>
      sortItemsByCycleCountPriority([makeItem()], null as unknown as Record<string, number>),
    ).toThrow("Items and days map required");
  });

  it("returns an empty array for empty items", () => {
    expect(sortItemsByCycleCountPriority([], { "SKU-1": 5 })).toEqual([]);
  });

  it("sorts items with the most days since count first", () => {
    const a = makeItem({ sku: "A" });
    const b = makeItem({ sku: "B" });
    const c = makeItem({ sku: "C" });
    const result = sortItemsByCycleCountPriority([a, b, c], { A: 10, B: 50, C: 30 });
    expect(result.map((i) => i.sku)).toEqual(["B", "C", "A"]);
  });

  it("treats SKUs missing from the days map as zero days", () => {
    const a = makeItem({ sku: "A" });
    const b = makeItem({ sku: "B" });
    const result = sortItemsByCycleCountPriority([a, b], { B: 5 });
    expect(result.map((i) => i.sku)).toEqual(["B", "A"]);
  });

  it("keeps the original order when all days are equal", () => {
    const a = makeItem({ sku: "A" });
    const b = makeItem({ sku: "B" });
    const c = makeItem({ sku: "C" });
    const result = sortItemsByCycleCountPriority([a, b, c], { A: 7, B: 7, C: 7 });
    expect(result.map((i) => i.sku)).toEqual(["A", "B", "C"]);
  });

  it("returns a new array and does not mutate the input", () => {
    const a = makeItem({ sku: "A" });
    const b = makeItem({ sku: "B" });
    const input = [a, b];
    const result = sortItemsByCycleCountPriority(input, { A: 1, B: 9 });
    expect(result).not.toBe(input);
    expect(input.map((i) => i.sku)).toEqual(["A", "B"]);
  });

  it("returns items in input order when the days map is empty", () => {
    const a = makeItem({ sku: "A" });
    const b = makeItem({ sku: "B" });
    const result = sortItemsByCycleCountPriority([a, b], {});
    expect(result.map((i) => i.sku)).toEqual(["A", "B"]);
  });
});

describe("calculateCycleCountWorkload", () => {
  it("throws when items are missing", () => {
    expect(() => calculateCycleCountWorkload(null as unknown as WarehouseItem[])).toThrow(
      "Items required",
    );
  });

  it("returns zero for an empty list", () => {
    expect(calculateCycleCountWorkload([])).toBe(0);
  });

  it("counts a quantity of zero as one unit of work", () => {
    expect(calculateCycleCountWorkload([makeItem({ quantity: 0 })])).toBe(1);
  });

  it("counts quantities under 10 as one unit of work", () => {
    expect(calculateCycleCountWorkload([makeItem({ quantity: 9 })])).toBe(1);
  });

  it("counts exactly 10 units as one unit of work", () => {
    expect(calculateCycleCountWorkload([makeItem({ quantity: 10 })])).toBe(1);
  });

  it("floors quantities above a multiple of 10", () => {
    expect(calculateCycleCountWorkload([makeItem({ quantity: 25 })])).toBe(2);
  });

  it("scales large quantities by tens", () => {
    expect(calculateCycleCountWorkload([makeItem({ quantity: 1000 })])).toBe(100);
  });

  it("sums workload across multiple items with the per-item minimum", () => {
    const items = [
      makeItem({ quantity: 0 }),
      makeItem({ quantity: 25 }),
      makeItem({ quantity: 1000 }),
    ];
    expect(calculateCycleCountWorkload(items)).toBe(1 + 2 + 100);
  });
});
