import { describe, it, expect } from "vitest";
import {
  validateDisposalCompliance,
  calculateDisposalFee,
  validateDisposalAuthorization,
} from "../src/warehouse-disposal.js";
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

describe("validateDisposalCompliance", () => {
  it("throws when the item is missing", () => {
    expect(() => validateDisposalCompliance(null as unknown as WarehouseItem, "RECYCLE")).toThrow(
      "Item and disposal method required",
    );
  });

  it("throws when the item is undefined", () => {
    expect(() => validateDisposalCompliance(undefined as unknown as WarehouseItem, "RECYCLE")).toThrow(
      "Item and disposal method required",
    );
  });

  it("throws when the disposal method is an empty string", () => {
    expect(() => validateDisposalCompliance(makeItem(), "")).toThrow("Item and disposal method required");
  });

  it("throws when the disposal method is null", () => {
    expect(() => validateDisposalCompliance(makeItem(), null as unknown as string)).toThrow(
      "Item and disposal method required",
    );
  });

  it("returns true for a non-hazardous item with any disposal method", () => {
    expect(validateDisposalCompliance(makeItem({ sku: "BOX-1" }), "LANDFILL")).toBe(true);
    expect(validateDisposalCompliance(makeItem({ sku: "BOX-1" }), "HAZARDOUS_INCINERATION")).toBe(true);
  });

  it("returns true for a HAZ- item disposed by HAZARDOUS_INCINERATION", () => {
    expect(validateDisposalCompliance(makeItem({ sku: "HAZ-ACID" }), "HAZARDOUS_INCINERATION")).toBe(true);
  });

  it("returns false for a HAZ- item disposed by any other method", () => {
    expect(validateDisposalCompliance(makeItem({ sku: "HAZ-ACID" }), "LANDFILL")).toBe(false);
    expect(validateDisposalCompliance(makeItem({ sku: "HAZ-ACID" }), "RECYCLE")).toBe(false);
  });

  it("matches the HAZ- prefix case-insensitively", () => {
    expect(validateDisposalCompliance(makeItem({ sku: "haz-acid" }), "LANDFILL")).toBe(false);
    expect(validateDisposalCompliance(makeItem({ sku: "Haz-Acid" }), "HAZARDOUS_INCINERATION")).toBe(true);
  });

  it("matches the disposal method case-insensitively", () => {
    expect(validateDisposalCompliance(makeItem({ sku: "HAZ-ACID" }), "hazardous_incineration")).toBe(true);
  });

  it("does not treat a SKU that merely contains HAZ- as hazardous", () => {
    expect(validateDisposalCompliance(makeItem({ sku: "BOX-HAZ-1" }), "LANDFILL")).toBe(true);
  });

  it("does not match a HAZ prefix without the dash", () => {
    expect(validateDisposalCompliance(makeItem({ sku: "HAZACID" }), "LANDFILL")).toBe(true);
  });
});

describe("calculateDisposalFee", () => {
  it("throws when the item is missing", () => {
    expect(() => calculateDisposalFee(null as unknown as WarehouseItem, "RECYCLE")).toThrow(
      "Item and disposal method required",
    );
  });

  it("throws when the item is undefined", () => {
    expect(() => calculateDisposalFee(undefined as unknown as WarehouseItem, "RECYCLE")).toThrow(
      "Item and disposal method required",
    );
  });

  it("throws when the disposal method is an empty string", () => {
    expect(() => calculateDisposalFee(makeItem(), "")).toThrow("Item and disposal method required");
  });

  it("throws when the disposal method is null", () => {
    expect(() => calculateDisposalFee(makeItem(), null as unknown as string)).toThrow(
      "Item and disposal method required",
    );
  });

  it("charges 2.0 per kg for a standard disposal method", () => {
    expect(calculateDisposalFee(makeItem({ weightKg: 10 }), "LANDFILL")).toBe(20);
  });

  it("charges 4x the base rate for HAZARDOUS_INCINERATION", () => {
    expect(calculateDisposalFee(makeItem({ weightKg: 10 }), "HAZARDOUS_INCINERATION")).toBe(80);
  });

  it("matches HAZARDOUS_INCINERATION case-insensitively", () => {
    expect(calculateDisposalFee(makeItem({ weightKg: 10 }), "hazardous_incineration")).toBe(80);
  });

  it("returns 0 for an item weighing 0 kg", () => {
    expect(calculateDisposalFee(makeItem({ weightKg: 0 }), "HAZARDOUS_INCINERATION")).toBe(0);
  });

  it("does not apply the hazardous multiplier based on SKU", () => {
    expect(calculateDisposalFee(makeItem({ sku: "HAZ-ACID", weightKg: 10 }), "LANDFILL")).toBe(20);
  });

  it("rounds the fee to two decimal places", () => {
    expect(calculateDisposalFee(makeItem({ weightKg: 1.234 }), "LANDFILL")).toBe(2.47);
    expect(calculateDisposalFee(makeItem({ weightKg: 0.333 }), "LANDFILL")).toBe(0.67);
  });

  it("returns a value already at two decimals unchanged", () => {
    expect(calculateDisposalFee(makeItem({ weightKg: 0.25 }), "LANDFILL")).toBe(0.5);
  });
});

describe("validateDisposalAuthorization", () => {
  it("returns true for a value starting with AUTH-", () => {
    expect(validateDisposalAuthorization("AUTH-1234")).toBe(true);
  });

  it("returns true for a bare AUTH- prefix with no body", () => {
    expect(validateDisposalAuthorization("AUTH-")).toBe(true);
  });

  it("returns false for an empty string", () => {
    expect(validateDisposalAuthorization("")).toBe(false);
  });

  it("returns false for a non-string value", () => {
    expect(validateDisposalAuthorization(42 as unknown as string)).toBe(false);
    expect(validateDisposalAuthorization(null as unknown as string)).toBe(false);
    expect(validateDisposalAuthorization(undefined as unknown as string)).toBe(false);
  });

  it("returns false when the prefix is missing", () => {
    expect(validateDisposalAuthorization("1234")).toBe(false);
  });

  it("returns false when the value is only the prefix body without the AUTH- prefix", () => {
    expect(validateDisposalAuthorization("JOHN-AUTH-1")).toBe(false);
  });

  it("is case-sensitive about the AUTH- prefix", () => {
    expect(validateDisposalAuthorization("auth-1234")).toBe(false);
  });

  it("ignores leading and trailing whitespace around the value", () => {
    expect(validateDisposalAuthorization("  AUTH-1234  ")).toBe(true);
  });

  it("returns false for whitespace-only input", () => {
    expect(validateDisposalAuthorization("   ")).toBe(false);
  });
});
