import { describe, it, expect } from "vitest";
import {
  validateBarcodeFormat,
  generateItemBarcode,
  validateBarcodeMatch,
} from "../src/warehouse-barcode-validation.js";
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

describe("validateBarcodeFormat", () => {
  it("returns false for an empty string", () => {
    expect(validateBarcodeFormat("")).toBe(false);
  });

  it("returns false for null or undefined input", () => {
    expect(validateBarcodeFormat(null as unknown as string)).toBe(false);
    expect(validateBarcodeFormat(undefined as unknown as string)).toBe(false);
  });

  it("returns false for a non-string input", () => {
    expect(validateBarcodeFormat(12345678 as unknown as string)).toBe(false);
  });

  it("returns false when the trimmed length is below 8", () => {
    expect(validateBarcodeFormat("ABCD123")).toBe(false);
  });

  it("accepts a barcode of exactly 8 characters", () => {
    expect(validateBarcodeFormat("ABCD1234")).toBe(true);
  });

  it("accepts a barcode of exactly 20 characters", () => {
    expect(validateBarcodeFormat("A".repeat(20))).toBe(true);
  });

  it("returns false when the length is above 20", () => {
    expect(validateBarcodeFormat("A".repeat(21))).toBe(false);
  });

  it("measures length after trimming surrounding whitespace", () => {
    expect(validateBarcodeFormat("  ABCD1234  ")).toBe(true);
    expect(validateBarcodeFormat("   ABC   ")).toBe(false);
  });

  it("returns false for whitespace-only input", () => {
    expect(validateBarcodeFormat("          ")).toBe(false);
  });

  it("accepts letters, digits and hyphens", () => {
    expect(validateBarcodeFormat("BC-SKU-0001")).toBe(true);
  });

  it("accepts lowercase letters case-insensitively", () => {
    expect(validateBarcodeFormat("abcd-1234")).toBe(true);
  });

  it("returns false for an embedded space", () => {
    expect(validateBarcodeFormat("ABCD 1234")).toBe(false);
  });

  it("returns false for underscores", () => {
    expect(validateBarcodeFormat("ABCD_1234")).toBe(false);
  });

  it("returns false for special characters", () => {
    expect(validateBarcodeFormat("ABCD1234!")).toBe(false);
    expect(validateBarcodeFormat("ABCD/1234")).toBe(false);
  });
});

describe("generateItemBarcode", () => {
  it("throws when the item is null", () => {
    expect(() => generateItemBarcode(null as unknown as WarehouseItem)).toThrow(
      "Item and SKU required for barcode generation",
    );
  });

  it("throws when the SKU is empty", () => {
    expect(() => generateItemBarcode(makeItem({ sku: "" }))).toThrow(
      "Item and SKU required for barcode generation",
    );
  });

  it("builds the barcode from the cleaned, uppercased SKU and zone", () => {
    expect(generateItemBarcode(makeItem({ sku: "sku-1", zone: "a" }))).toBe("BC-SKU1-A");
  });

  it("strips non-alphanumeric characters from the SKU", () => {
    expect(generateItemBarcode(makeItem({ sku: "ab-12 c/d", zone: "B" }))).toBe("BC-AB12CD-B");
  });

  it("uppercases a lowercase SKU", () => {
    expect(generateItemBarcode(makeItem({ sku: "abc123", zone: "Z" }))).toBe("BC-ABC123-Z");
  });

  it("produces an empty SKU segment when the SKU has no alphanumeric characters", () => {
    expect(generateItemBarcode(makeItem({ sku: "---", zone: "A" }))).toBe("BC--A");
  });

  it("throws a TypeError when the zone is missing", () => {
    expect(() =>
      generateItemBarcode(makeItem({ zone: undefined as unknown as string })),
    ).toThrow(TypeError);
  });
});

describe("validateBarcodeMatch", () => {
  it("throws when the item is null", () => {
    expect(() =>
      validateBarcodeMatch(null as unknown as WarehouseItem, "BC-SKU1-A"),
    ).toThrow("Item and scanned barcode required");
  });

  it("throws when the scanned barcode is empty", () => {
    expect(() => validateBarcodeMatch(makeItem(), "")).toThrow(
      "Item and scanned barcode required",
    );
  });

  it("propagates the generation error when the SKU is empty", () => {
    expect(() => validateBarcodeMatch(makeItem({ sku: "" }), "BC-SKU1-A")).toThrow(
      "Item and SKU required for barcode generation",
    );
  });

  it("returns true when the scanned barcode equals the generated barcode", () => {
    expect(validateBarcodeMatch(makeItem({ sku: "sku-1", zone: "A" }), "BC-SKU1-A")).toBe(true);
  });

  it("compares case-insensitively", () => {
    expect(validateBarcodeMatch(makeItem({ sku: "sku-1", zone: "A" }), "bc-sku1-a")).toBe(true);
  });

  it("ignores surrounding whitespace on the scanned barcode", () => {
    expect(validateBarcodeMatch(makeItem({ sku: "sku-1", zone: "A" }), "  BC-SKU1-A \n")).toBe(true);
  });

  it("returns false when the scanned barcode belongs to a different zone", () => {
    expect(validateBarcodeMatch(makeItem({ sku: "sku-1", zone: "A" }), "BC-SKU1-B")).toBe(false);
  });

  it("returns false when the scanned barcode belongs to a different SKU", () => {
    expect(validateBarcodeMatch(makeItem({ sku: "sku-1", zone: "A" }), "BC-SKU2-A")).toBe(false);
  });

  it("returns false for a whitespace-only scanned barcode", () => {
    expect(validateBarcodeMatch(makeItem(), "   ")).toBe(false);
  });
});
