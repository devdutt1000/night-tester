import { describe, it, expect } from "vitest";
import {
  validateTemperatureRequirement,
  categorizeColdChainItem,
  validateColdChainContinuity,
} from "../src/warehouse-cold-chain.js";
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

describe("validateTemperatureRequirement", () => {
  it("throws when the item is missing", () => {
    expect(() => validateTemperatureRequirement(null as unknown as WarehouseItem, 4)).toThrow("Item required");
  });

  it("throws when the item is undefined", () => {
    expect(() => validateTemperatureRequirement(undefined as unknown as WarehouseItem, 4)).toThrow("Item required");
  });

  it("returns true for a COLD- item at exactly 2C", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "COLD-MILK" }), 2)).toBe(true);
  });

  it("returns true for a COLD- item at exactly 8C", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "COLD-MILK" }), 8)).toBe(true);
  });

  it("returns true for a COLD- item within the 2-8C range", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "COLD-MILK" }), 5)).toBe(true);
  });

  it("returns false for a COLD- item below 2C", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "COLD-MILK" }), 1.9)).toBe(false);
  });

  it("returns false for a COLD- item above 8C", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "COLD-MILK" }), 8.1)).toBe(false);
  });

  it("returns false for a COLD- item stored frozen", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "COLD-MILK" }), -18)).toBe(false);
  });

  it("returns true for a FROZEN- item at exactly -18C", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "FROZEN-PEAS" }), -18)).toBe(true);
  });

  it("returns true for a FROZEN- item colder than -18C", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "FROZEN-PEAS" }), -25)).toBe(true);
  });

  it("returns false for a FROZEN- item at -17C", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "FROZEN-PEAS" }), -17)).toBe(false);
  });

  it("returns false for a FROZEN- item in refrigerated range", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "FROZEN-PEAS" }), 4)).toBe(false);
  });

  it("returns true for an ambient item at any temperature", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "BOX-1" }), 40)).toBe(true);
    expect(validateTemperatureRequirement(makeItem({ sku: "BOX-1" }), -40)).toBe(true);
  });

  it("matches COLD- prefix case-insensitively", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "cold-milk" }), 4)).toBe(true);
    expect(validateTemperatureRequirement(makeItem({ sku: "cold-milk" }), 20)).toBe(false);
  });

  it("matches FROZEN- prefix case-insensitively", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "frozen-peas" }), -20)).toBe(true);
    expect(validateTemperatureRequirement(makeItem({ sku: "frozen-peas" }), 0)).toBe(false);
  });

  it("does not treat a SKU that merely contains COLD- as refrigerated", () => {
    expect(validateTemperatureRequirement(makeItem({ sku: "BOX-COLD-1" }), 40)).toBe(true);
  });
});

describe("categorizeColdChainItem", () => {
  it("throws when the item is missing", () => {
    expect(() => categorizeColdChainItem(null as unknown as WarehouseItem)).toThrow("Item required");
  });

  it("throws when the item is undefined", () => {
    expect(() => categorizeColdChainItem(undefined as unknown as WarehouseItem)).toThrow("Item required");
  });

  it("categorizes a COLD- sku as refrigerated", () => {
    expect(categorizeColdChainItem(makeItem({ sku: "COLD-MILK" }))).toBe("refrigerated");
  });

  it("categorizes a FROZEN- sku as frozen", () => {
    expect(categorizeColdChainItem(makeItem({ sku: "FROZEN-PEAS" }))).toBe("frozen");
  });

  it("categorizes any other sku as ambient", () => {
    expect(categorizeColdChainItem(makeItem({ sku: "BOX-1" }))).toBe("ambient");
  });

  it("categorizes lowercase prefixes case-insensitively", () => {
    expect(categorizeColdChainItem(makeItem({ sku: "cold-milk" }))).toBe("refrigerated");
    expect(categorizeColdChainItem(makeItem({ sku: "Frozen-Peas" }))).toBe("frozen");
  });

  it("categorizes a sku with an empty string as ambient", () => {
    expect(categorizeColdChainItem(makeItem({ sku: "" }))).toBe("ambient");
  });

  it("does not match a prefix without the dash", () => {
    expect(categorizeColdChainItem(makeItem({ sku: "COLDMILK" }))).toBe("ambient");
    expect(categorizeColdChainItem(makeItem({ sku: "FROZENPEAS" }))).toBe("ambient");
  });
});

describe("validateColdChainContinuity", () => {
  it("throws when recorded temperatures are missing", () => {
    expect(() => validateColdChainContinuity(null as unknown as number[], 0)).toThrow("Recorded temperatures required");
  });

  it("throws when recorded temperatures are undefined", () => {
    expect(() => validateColdChainContinuity(undefined as unknown as number[], 0)).toThrow("Recorded temperatures required");
  });

  it("throws when max allowed excursions is negative", () => {
    expect(() => validateColdChainContinuity([4, 5], -1)).toThrow("Max excursions cannot be negative");
  });

  it("returns true for an empty temperature log", () => {
    expect(validateColdChainContinuity([], 0)).toBe(true);
  });

  it("returns true when no readings exceed 8C", () => {
    expect(validateColdChainContinuity([2, 4, 8], 0)).toBe(true);
  });

  it("does not count a reading of exactly 8.0C as an excursion", () => {
    expect(validateColdChainContinuity([8.0, 8.0], 0)).toBe(true);
  });

  it("returns false when a single excursion exceeds a zero allowance", () => {
    expect(validateColdChainContinuity([4, 8.5, 4], 0)).toBe(false);
  });

  it("returns true when excursions equal the allowance", () => {
    expect(validateColdChainContinuity([9, 4, 10], 2)).toBe(true);
  });

  it("returns false when excursions exceed the allowance", () => {
    expect(validateColdChainContinuity([9, 10, 11], 2)).toBe(false);
  });

  it("counts only readings above 8C, ignoring cold readings", () => {
    expect(validateColdChainContinuity([-20, -5, 0, 3, 7.9, 8.1], 1)).toBe(true);
  });

  it("treats negative temperatures as non-excursions", () => {
    expect(validateColdChainContinuity([-30, -18, -1], 0)).toBe(true);
  });
});
