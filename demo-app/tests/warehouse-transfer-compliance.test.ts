import { describe, it, expect } from "vitest";
import {
  validateTransferCompliance,
  filterCompliantTransferItems,
  calculateTransferComplianceRiskScore,
} from "../src/warehouse-transfer-compliance.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function item(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "SKU-1",
    quantity: 1,
    weightKg: 1,
    volumeCubicMeters: 0.01,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateTransferCompliance", () => {
  it("throws when the item is missing", () => {
    expect(() =>
      validateTransferCompliance(null as unknown as WarehouseItem, "A"),
    ).toThrow("Item and target zone required");
  });

  it("throws when the target zone is empty", () => {
    expect(() => validateTransferCompliance(item(), "")).toThrow(
      "Item and target zone required",
    );
  });

  it("rejects a non-hazard SKU moving into HAZARD", () => {
    expect(validateTransferCompliance(item({ sku: "SKU-1" }), "HAZARD")).toBe(
      false,
    );
  });

  it("accepts a HAZ- SKU moving into HAZARD", () => {
    expect(validateTransferCompliance(item({ sku: "HAZ-9" }), "HAZARD")).toBe(
      true,
    );
  });

  it("treats the HAZARD zone check case-insensitively", () => {
    expect(validateTransferCompliance(item({ sku: "SKU-1" }), "hazard")).toBe(
      false,
    );
    expect(validateTransferCompliance(item({ sku: "HAZ-9" }), "Hazard")).toBe(
      true,
    );
  });

  it("requires the HAZ- prefix in uppercase", () => {
    expect(validateTransferCompliance(item({ sku: "haz-9" }), "HAZARD")).toBe(
      false,
    );
  });

  it("does not require the HAZ- prefix outside HAZARD", () => {
    expect(validateTransferCompliance(item({ sku: "SKU-1" }), "A")).toBe(true);
  });

  it("rejects an item over 100kg moving onto MEZZANINE", () => {
    expect(
      validateTransferCompliance(item({ weightKg: 101 }), "MEZZANINE"),
    ).toBe(false);
  });

  it("accepts an item of exactly 100kg on MEZZANINE", () => {
    expect(
      validateTransferCompliance(item({ weightKg: 100 }), "MEZZANINE"),
    ).toBe(true);
  });

  it("treats the MEZZANINE check case-insensitively", () => {
    expect(
      validateTransferCompliance(item({ weightKg: 150 }), "mezzanine"),
    ).toBe(false);
  });

  it("allows heavy items in zones other than MEZZANINE", () => {
    expect(validateTransferCompliance(item({ weightKg: 500 }), "A")).toBe(true);
  });

  it("allows light items on MEZZANINE", () => {
    expect(validateTransferCompliance(item({ weightKg: 20 }), "MEZZANINE")).toBe(
      true,
    );
  });

  it("allows a HAZ- item that is heavy when the zone is HAZARD", () => {
    expect(
      validateTransferCompliance(
        item({ sku: "HAZ-1", weightKg: 200 }),
        "HAZARD",
      ),
    ).toBe(true);
  });
});

describe("filterCompliantTransferItems", () => {
  it("throws when items are missing", () => {
    expect(() =>
      filterCompliantTransferItems(null as unknown as WarehouseItem[], "A"),
    ).toThrow("Items and target zone required");
  });

  it("throws when the target zone is empty", () => {
    expect(() => filterCompliantTransferItems([item()], "")).toThrow(
      "Items and target zone required",
    );
  });

  it("returns an empty array for an empty input", () => {
    expect(filterCompliantTransferItems([], "HAZARD")).toEqual([]);
  });

  it("keeps only items that pass validation, preserving order", () => {
    const a = item({ sku: "HAZ-1" });
    const b = item({ sku: "SKU-2" });
    const c = item({ sku: "HAZ-3" });
    expect(filterCompliantTransferItems([a, b, c], "HAZARD")).toEqual([a, c]);
  });

  it("drops heavy items for MEZZANINE", () => {
    const light = item({ sku: "L", weightKg: 10 });
    const heavy = item({ sku: "H", weightKg: 300 });
    expect(filterCompliantTransferItems([light, heavy], "MEZZANINE")).toEqual([
      light,
    ]);
  });

  it("returns every item when all are compliant", () => {
    const items = [item({ sku: "A-1" }), item({ sku: "A-2" })];
    expect(filterCompliantTransferItems(items, "A")).toEqual(items);
  });

  it("does not mutate the input array", () => {
    const items = [item({ sku: "SKU-1" }), item({ sku: "HAZ-2" })];
    const snapshot = [...items];
    filterCompliantTransferItems(items, "HAZARD");
    expect(items).toEqual(snapshot);
  });
});

describe("calculateTransferComplianceRiskScore", () => {
  it("throws when items are missing", () => {
    expect(() =>
      calculateTransferComplianceRiskScore(null as unknown as WarehouseItem[]),
    ).toThrow("Items required");
  });

  it("returns 0 for an empty list", () => {
    expect(calculateTransferComplianceRiskScore([])).toBe(0);
  });

  it("returns 0 for light, non-fragile items", () => {
    expect(
      calculateTransferComplianceRiskScore([item({ weightKg: 10 })]),
    ).toBe(0);
  });

  it("adds 2 for a fragile item", () => {
    expect(
      calculateTransferComplianceRiskScore([item({ isFragile: true })]),
    ).toBe(2);
  });

  it("adds 5 for an item heavier than 50kg", () => {
    expect(
      calculateTransferComplianceRiskScore([item({ weightKg: 51 })]),
    ).toBe(5);
  });

  it("does not add the weight penalty at exactly 50kg", () => {
    expect(
      calculateTransferComplianceRiskScore([item({ weightKg: 50 })]),
    ).toBe(0);
  });

  it("adds both penalties for a fragile heavy item", () => {
    expect(
      calculateTransferComplianceRiskScore([
        item({ isFragile: true, weightKg: 80 }),
      ]),
    ).toBe(7);
  });

  it("sums scores across multiple items", () => {
    expect(
      calculateTransferComplianceRiskScore([
        item({ isFragile: true }),
        item({ weightKg: 60 }),
        item({ isFragile: true, weightKg: 60 }),
        item({ weightKg: 5 }),
      ]),
    ).toBe(2 + 5 + 7);
  });
});
