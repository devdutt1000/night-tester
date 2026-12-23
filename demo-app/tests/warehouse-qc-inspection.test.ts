import { describe, it, expect } from "vitest";
import {
  validateQCPassed,
  calculateQ検査SampleCount,
  validateQCQualityThreshold,
} from "../src/warehouse-qc-inspection.js";
import type { WarehouseItem } from "../src/warehouse-types.js";

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
  return {
    sku: "SKU-1",
    quantity: 10,
    weightKg: 1,
    volumeCubicMeters: 0.1,
    isFragile: false,
    zone: "A",
    ...overrides,
  };
}

describe("validateQCPassed", () => {
  it("throws when the item is missing", () => {
    expect(() => validateQCPassed(null as unknown as WarehouseItem, "all good")).toThrow(
      "Item required",
    );
  });

  it("checks the item before the notes", () => {
    expect(() => validateQCPassed(null as unknown as WarehouseItem, "")).toThrow("Item required");
  });

  it("throws when the notes are empty", () => {
    expect(() => validateQCPassed(makeItem(), "")).toThrow("Inspection notes required");
  });

  it("throws when the notes are whitespace only", () => {
    expect(() => validateQCPassed(makeItem(), "   \t\n ")).toThrow("Inspection notes required");
  });

  it("throws when the notes are null", () => {
    expect(() => validateQCPassed(makeItem(), null as unknown as string)).toThrow(
      "Inspection notes required",
    );
  });

  it("returns true for clean notes", () => {
    expect(validateQCPassed(makeItem(), "Inspected, no issues found")).toBe(true);
  });

  it("returns false when notes mention 'damaged'", () => {
    expect(validateQCPassed(makeItem(), "Carton damaged on arrival")).toBe(false);
  });

  it("returns false when notes mention 'defect'", () => {
    expect(validateQCPassed(makeItem(), "Surface defect near corner")).toBe(false);
  });

  it("returns false when notes mention 'rejected'", () => {
    expect(validateQCPassed(makeItem(), "Batch rejected by inspector")).toBe(false);
  });

  it("matches the failure keywords case-insensitively", () => {
    expect(validateQCPassed(makeItem(), "DAMAGED")).toBe(false);
    expect(validateQCPassed(makeItem(), "Defect found")).toBe(false);
    expect(validateQCPassed(makeItem(), "ReJeCtEd")).toBe(false);
  });

  it("matches keywords as substrings", () => {
    expect(validateQCPassed(makeItem(), "undamaged seal")).toBe(false);
  });

  it("does not fail on similar words that lack a keyword", () => {
    expect(validateQCPassed(makeItem(), "reject none, no faults")).toBe(true);
  });

  it("does not depend on item fields beyond presence", () => {
    expect(validateQCPassed(makeItem({ isFragile: true, quantity: 0 }), "ok")).toBe(true);
  });
});

describe("calculateQ検査SampleCount", () => {
  it("throws for a negative batch quantity", () => {
    expect(() => calculateQ検査SampleCount(-1)).toThrow("Batch quantity cannot be negative");
  });

  it("returns 0 for an empty batch", () => {
    expect(calculateQ検査SampleCount(0)).toBe(0);
  });

  it("returns 1 for a batch of one", () => {
    expect(calculateQ検査SampleCount(1)).toBe(1);
  });

  it("rounds the square root up for non-square batch sizes", () => {
    expect(calculateQ検査SampleCount(2)).toBe(2);
    expect(calculateQ検査SampleCount(5)).toBe(3);
    expect(calculateQ検査SampleCount(101)).toBe(11);
  });

  it("returns the exact square root for perfect squares", () => {
    expect(calculateQ検査SampleCount(4)).toBe(2);
    expect(calculateQ検査SampleCount(100)).toBe(10);
  });

  it("never returns less than 1 for a positive fractional batch", () => {
    expect(calculateQ検査SampleCount(0.5)).toBe(1);
  });
});

describe("validateQCQualityThreshold", () => {
  it("throws when the passed count is negative", () => {
    expect(() => validateQCQualityThreshold(-1, 10)).toThrow("Counts cannot be negative");
  });

  it("throws when the total sample count is negative", () => {
    expect(() => validateQCQualityThreshold(0, -1)).toThrow("Counts cannot be negative");
  });

  it("throws when passed exceeds total", () => {
    expect(() => validateQCQualityThreshold(11, 10)).toThrow(
      "Passed count cannot exceed total sample count",
    );
  });

  it("checks negative counts before the passed-over-total rule", () => {
    expect(() => validateQCQualityThreshold(-1, -2)).toThrow("Counts cannot be negative");
  });

  it("returns true for an empty sample", () => {
    expect(validateQCQualityThreshold(0, 0)).toBe(true);
  });

  it("returns true when every sampled item passed", () => {
    expect(validateQCQualityThreshold(1, 1)).toBe(true);
    expect(validateQCQualityThreshold(100, 100)).toBe(true);
  });

  it("returns true at exactly the 95% threshold", () => {
    expect(validateQCQualityThreshold(19, 20)).toBe(true);
    expect(validateQCQualityThreshold(95, 100)).toBe(true);
  });

  it("returns false just below the 95% threshold", () => {
    expect(validateQCQualityThreshold(94, 100)).toBe(false);
    expect(validateQCQualityThreshold(18, 20)).toBe(false);
  });

  it("returns false when no sampled item passed", () => {
    expect(validateQCQualityThreshold(0, 5)).toBe(false);
  });
});
