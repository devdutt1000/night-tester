import { describe, it, expect } from "vitest";
import {
  validateSeasonalSlotting,
  calculateSeasonalPriorityScore,
  filterSeasonalItems,
} from "../src/warehouse-seasonal-slotting.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "STD-1",
    quantity: 1,
    weightKg: 1,
    volumeCubicMeters: 0.01,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateSeasonalSlotting", () => {
  it("throws when the item is null", () => {
    expect(() =>
      validateSeasonalSlotting(null as unknown as WarehouseItem, 6),
    ).toThrow("Item required");
  });

  it("throws when the item is undefined", () => {
    expect(() =>
      validateSeasonalSlotting(undefined as unknown as WarehouseItem, 6),
    ).toThrow("Item required");
  });

  it("throws when the month is below 1", () => {
    expect(() => validateSeasonalSlotting(makeItem(), 0)).toThrow(
      "Month must be between 1 and 12",
    );
  });

  it("throws when the month is above 12", () => {
    expect(() => validateSeasonalSlotting(makeItem(), 13)).toThrow(
      "Month must be between 1 and 12",
    );
  });

  it("accepts the boundary months 1 and 12", () => {
    expect(validateSeasonalSlotting(makeItem(), 1)).toBe(true);
    expect(validateSeasonalSlotting(makeItem(), 12)).toBe(true);
  });

  it("returns true for an XMAS item in Oct-Dec", () => {
    expect(validateSeasonalSlotting(makeItem({ sku: "XMAS-TREE" }), 11)).toBe(true);
  });

  it("returns true for a SUMMER item in May-Aug", () => {
    expect(validateSeasonalSlotting(makeItem({ sku: "SUMMER-FAN" }), 6)).toBe(true);
  });

  it("returns true for an XMAS item outside Oct-Dec", () => {
    expect(validateSeasonalSlotting(makeItem({ sku: "XMAS-TREE" }), 3)).toBe(true);
  });

  it("returns true for a SUMMER item outside May-Aug", () => {
    expect(validateSeasonalSlotting(makeItem({ sku: "SUMMER-FAN" }), 1)).toBe(true);
  });

  it("returns true for a standard item", () => {
    expect(validateSeasonalSlotting(makeItem({ sku: "STD-1" }), 7)).toBe(true);
  });

  it("matches seasonal SKU prefixes case-insensitively", () => {
    expect(validateSeasonalSlotting(makeItem({ sku: "xmas-lights" }), 12)).toBe(true);
  });
});

describe("calculateSeasonalPriorityScore", () => {
  it("throws when the item is null", () => {
    expect(() =>
      calculateSeasonalPriorityScore(null as unknown as WarehouseItem, 6),
    ).toThrow("Item required");
  });

  it("throws when the item is undefined", () => {
    expect(() =>
      calculateSeasonalPriorityScore(undefined as unknown as WarehouseItem, 6),
    ).toThrow("Item required");
  });

  it("throws when the month is below 1", () => {
    expect(() => calculateSeasonalPriorityScore(makeItem(), 0)).toThrow(
      "Month must be between 1 and 12",
    );
  });

  it("throws when the month is above 12", () => {
    expect(() => calculateSeasonalPriorityScore(makeItem(), 13)).toThrow(
      "Month must be between 1 and 12",
    );
  });

  it("returns 10 for an XMAS item in October", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "XMAS-TREE" }), 10)).toBe(10);
  });

  it("returns 10 for an XMAS item in December", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "XMAS-TREE" }), 12)).toBe(10);
  });

  it("returns 1 for an XMAS item in September", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "XMAS-TREE" }), 9)).toBe(1);
  });

  it("returns 10 for a SUMMER item in May", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "SUMMER-FAN" }), 5)).toBe(10);
  });

  it("returns 10 for a SUMMER item in August", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "SUMMER-FAN" }), 8)).toBe(10);
  });

  it("returns 1 for a SUMMER item in April", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "SUMMER-FAN" }), 4)).toBe(1);
  });

  it("returns 1 for a SUMMER item in September", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "SUMMER-FAN" }), 9)).toBe(1);
  });

  it("returns 1 for a standard item in any month", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "STD-1" }), 6)).toBe(1);
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "STD-1" }), 11)).toBe(1);
  });

  it("matches the SKU prefix case-insensitively", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "summer-fan" }), 7)).toBe(10);
  });

  it("does not match a SKU that only contains the prefix mid-string", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "PRE-XMAS-1" }), 11)).toBe(1);
  });

  it("does not match a SKU missing the hyphen after the prefix", () => {
    expect(calculateSeasonalPriorityScore(makeItem({ sku: "XMAS" }), 11)).toBe(1);
  });
});

describe("filterSeasonalItems", () => {
  it("throws when the items list is null", () => {
    expect(() =>
      filterSeasonalItems(null as unknown as WarehouseItem[], 6),
    ).toThrow("Items required");
  });

  it("throws when the items list is undefined", () => {
    expect(() =>
      filterSeasonalItems(undefined as unknown as WarehouseItem[], 6),
    ).toThrow("Items required");
  });

  it("returns an empty array for an empty input", () => {
    expect(filterSeasonalItems([], 11)).toEqual([]);
  });

  it("keeps only items with a priority score above 5", () => {
    const xmas = makeItem({ sku: "XMAS-TREE" });
    const summer = makeItem({ sku: "SUMMER-FAN" });
    const standard = makeItem({ sku: "STD-1" });
    const result = filterSeasonalItems([standard, xmas, summer], 11);
    expect(result).toEqual([xmas]);
  });

  it("returns the in-season SUMMER items in summer months", () => {
    const summer = makeItem({ sku: "SUMMER-FAN" });
    const xmas = makeItem({ sku: "XMAS-TREE" });
    expect(filterSeasonalItems([summer, xmas], 7)).toEqual([summer]);
  });

  it("returns an empty array when no item is in season", () => {
    const items = [makeItem({ sku: "STD-1" }), makeItem({ sku: "XMAS-TREE" })];
    expect(filterSeasonalItems(items, 2)).toEqual([]);
  });

  it("preserves input order of the kept items", () => {
    const a = makeItem({ sku: "XMAS-A" });
    const b = makeItem({ sku: "XMAS-B" });
    const c = makeItem({ sku: "XMAS-C" });
    expect(filterSeasonalItems([a, b, c], 12)).toEqual([a, b, c]);
  });

  it("does not mutate the input array", () => {
    const items = [makeItem({ sku: "STD-1" }), makeItem({ sku: "XMAS-TREE" })];
    const snapshot = [...items];
    filterSeasonalItems(items, 11);
    expect(items).toEqual(snapshot);
  });

  it("throws the month error when items are present and the month is invalid", () => {
    expect(() => filterSeasonalItems([makeItem()], 0)).toThrow(
      "Month must be between 1 and 12",
    );
  });

  it("does not validate the month when the input is empty", () => {
    expect(filterSeasonalItems([], 0)).toEqual([]);
  });

  it("propagates the item error when an array element is null", () => {
    expect(() =>
      filterSeasonalItems([null as unknown as WarehouseItem], 6),
    ).toThrow("Item required");
  });
});
