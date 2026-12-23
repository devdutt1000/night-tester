import { describe, it, expect } from "vitest";
import {
  validateHazardousStorage,
  calculateHazardousInsuranceSurcharge,
  filterHazardousItems,
} from "../src/warehouse-hazard-storage.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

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

describe("validateHazardousStorage", () => {
  it("throws when the item is missing", () => {
    expect(() => validateHazardousStorage(null as unknown as WarehouseItem, "HAZARD")).toThrow("Item and zone required");
  });

  it("throws when the item is undefined", () => {
    expect(() => validateHazardousStorage(undefined as unknown as WarehouseItem, "HAZARD")).toThrow("Item and zone required");
  });

  it("throws when the zone is an empty string", () => {
    expect(() => validateHazardousStorage(makeItem({ sku: "HAZ-1" }), "")).toThrow("Item and zone required");
  });

  it("throws when the zone is null", () => {
    expect(() => validateHazardousStorage(makeItem(), null as unknown as string)).toThrow("Item and zone required");
  });

  it("returns true for a HAZ- item in the HAZARD zone", () => {
    expect(validateHazardousStorage(makeItem({ sku: "HAZ-ACID" }), "HAZARD")).toBe(true);
  });

  it("returns false for a HAZ- item outside the HAZARD zone", () => {
    expect(validateHazardousStorage(makeItem({ sku: "HAZ-ACID" }), "A")).toBe(false);
  });

  it("returns false for a non-HAZ item inside the HAZARD zone", () => {
    expect(validateHazardousStorage(makeItem({ sku: "PAPER-A4" }), "HAZARD")).toBe(false);
  });

  it("returns true for a non-HAZ item outside the HAZARD zone", () => {
    expect(validateHazardousStorage(makeItem({ sku: "PAPER-A4" }), "A")).toBe(true);
  });

  it("matches the HAZ- prefix case-insensitively", () => {
    expect(validateHazardousStorage(makeItem({ sku: "haz-acid" }), "HAZARD")).toBe(true);
    expect(validateHazardousStorage(makeItem({ sku: "Haz-acid" }), "A")).toBe(false);
  });

  it("matches the HAZARD zone case-insensitively", () => {
    expect(validateHazardousStorage(makeItem({ sku: "HAZ-ACID" }), "hazard")).toBe(true);
    expect(validateHazardousStorage(makeItem({ sku: "PAPER-A4" }), "Hazard")).toBe(false);
  });

  it("does not treat HAZ without the dash as hazmat", () => {
    expect(validateHazardousStorage(makeItem({ sku: "HAZACID" }), "A")).toBe(true);
    expect(validateHazardousStorage(makeItem({ sku: "HAZACID" }), "HAZARD")).toBe(false);
  });

  it("does not treat HAZARD- prefixed SKUs as hazmat", () => {
    expect(validateHazardousStorage(makeItem({ sku: "HAZARD-1" }), "HAZARD")).toBe(false);
  });

  it("does not treat a HAZ- substring that is not a prefix as hazmat", () => {
    expect(validateHazardousStorage(makeItem({ sku: "X-HAZ-1" }), "HAZARD")).toBe(false);
  });

  it("does not treat a zone with surrounding whitespace as the HAZARD zone", () => {
    expect(validateHazardousStorage(makeItem({ sku: "PAPER-A4" }), " HAZARD ")).toBe(true);
  });

  it("throws a TypeError when the SKU is missing", () => {
    expect(() => validateHazardousStorage({ sku: undefined } as unknown as WarehouseItem, "A")).toThrow(TypeError);
  });
});

describe("calculateHazardousInsuranceSurcharge", () => {
  it("throws when the items list is null", () => {
    expect(() => calculateHazardousInsuranceSurcharge(null as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("throws when the items list is undefined", () => {
    expect(() => calculateHazardousInsuranceSurcharge(undefined as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("returns 0 for an empty list", () => {
    expect(calculateHazardousInsuranceSurcharge([])).toBe(0);
  });

  it("returns 0 when no item is hazmat", () => {
    expect(calculateHazardousInsuranceSurcharge([makeItem({ sku: "PAPER-A4", weightKg: 50 })])).toBe(0);
  });

  it("charges 3.50 per kg for a single HAZ- item", () => {
    expect(calculateHazardousInsuranceSurcharge([makeItem({ sku: "HAZ-ACID", weightKg: 2 })])).toBe(7);
  });

  it("sums the surcharge across multiple HAZ- items", () => {
    const items = [
      makeItem({ sku: "HAZ-ACID", weightKg: 2 }),
      makeItem({ sku: "HAZ-SOLVENT", weightKg: 3 }),
    ];
    expect(calculateHazardousInsuranceSurcharge(items)).toBe(17.5);
  });

  it("ignores non-hazmat items in the sum", () => {
    const items = [
      makeItem({ sku: "HAZ-ACID", weightKg: 2 }),
      makeItem({ sku: "PAPER-A4", weightKg: 100 }),
    ];
    expect(calculateHazardousInsuranceSurcharge(items)).toBe(7);
  });

  it("matches the HAZ- prefix case-insensitively", () => {
    expect(calculateHazardousInsuranceSurcharge([makeItem({ sku: "haz-acid", weightKg: 2 })])).toBe(7);
  });

  it("contributes 0 for a HAZ- item with zero weight", () => {
    expect(calculateHazardousInsuranceSurcharge([makeItem({ sku: "HAZ-ACID", weightKg: 0 })])).toBe(0);
  });

  it("rounds the total to two decimal places", () => {
    // 1.004 kg * 3.50 = 3.514 -> 3.51
    expect(calculateHazardousInsuranceSurcharge([makeItem({ sku: "HAZ-ACID", weightKg: 1.004 })])).toBe(3.51);
  });

  it("does not count HAZARD- prefixed SKUs", () => {
    expect(calculateHazardousInsuranceSurcharge([makeItem({ sku: "HAZARD-1", weightKg: 10 })])).toBe(0);
  });
});

describe("filterHazardousItems", () => {
  it("throws when the items list is null", () => {
    expect(() => filterHazardousItems(null as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("throws when the items list is undefined", () => {
    expect(() => filterHazardousItems(undefined as unknown as WarehouseItem[])).toThrow("Items required");
  });

  it("returns an empty array for an empty input", () => {
    expect(filterHazardousItems([])).toEqual([]);
  });

  it("returns an empty array when no item is hazmat", () => {
    expect(filterHazardousItems([makeItem({ sku: "PAPER-A4" }), makeItem({ sku: "BOX-1" })])).toEqual([]);
  });

  it("keeps only HAZ- items and preserves their order", () => {
    const first = makeItem({ sku: "HAZ-ACID" });
    const second = makeItem({ sku: "PAPER-A4" });
    const third = makeItem({ sku: "HAZ-SOLVENT" });
    expect(filterHazardousItems([first, second, third])).toEqual([first, third]);
  });

  it("matches the HAZ- prefix case-insensitively", () => {
    const hazLower = makeItem({ sku: "haz-acid" });
    expect(filterHazardousItems([hazLower, makeItem({ sku: "PAPER-A4" })])).toEqual([hazLower]);
  });

  it("includes HAZ- items regardless of their zone", () => {
    const item = makeItem({ sku: "HAZ-ACID", zone: "A" });
    expect(filterHazardousItems([item])).toEqual([item]);
  });

  it("returns a new array and leaves the input unchanged", () => {
    const input = [makeItem({ sku: "HAZ-ACID" }), makeItem({ sku: "PAPER-A4" })];
    const snapshot = [...input];
    const result = filterHazardousItems(input);
    expect(result).not.toBe(input);
    expect(input).toEqual(snapshot);
  });
});
