import { describe, it, expect } from "vitest";
import {
  validateReturnInspection,
  determineReturnRestockDisposition,
  calculateReturnProcessingFee,
} from "../src/warehouse-returns-processing.js";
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

describe("validateReturnInspection", () => {
  it("throws when the item is missing", () => {
    expect(() => validateReturnInspection(null as unknown as WarehouseItem, "DAMAGED")).toThrow(
      "Item and return reason required",
    );
  });

  it("throws when the item is undefined", () => {
    expect(() => validateReturnInspection(undefined as unknown as WarehouseItem, "DAMAGED")).toThrow(
      "Item and return reason required",
    );
  });

  it("throws when the return reason is an empty string", () => {
    expect(() => validateReturnInspection(makeItem(), "")).toThrow("Item and return reason required");
  });

  it("throws when the return reason is null", () => {
    expect(() => validateReturnInspection(makeItem(), null as unknown as string)).toThrow(
      "Item and return reason required",
    );
  });

  it("returns false for a reason containing 'biohazard'", () => {
    expect(validateReturnInspection(makeItem(), "biohazard exposure")).toBe(false);
  });

  it("returns false for a reason containing 'contaminated'", () => {
    expect(validateReturnInspection(makeItem(), "contaminated packaging")).toBe(false);
  });

  it("matches the blocking keywords case-insensitively", () => {
    expect(validateReturnInspection(makeItem(), "BIOHAZARD")).toBe(false);
    expect(validateReturnInspection(makeItem(), "Contaminated")).toBe(false);
  });

  it("matches the blocking keywords as substrings", () => {
    expect(validateReturnInspection(makeItem(), "non-biohazardous item")).toBe(false);
  });

  it("returns true for a reason without a blocking keyword", () => {
    expect(validateReturnInspection(makeItem(), "changed mind")).toBe(true);
    expect(validateReturnInspection(makeItem(), "opened box")).toBe(true);
    expect(validateReturnInspection(makeItem(), "defective")).toBe(true);
  });

  it("returns true for a whitespace-only reason, which is not empty", () => {
    expect(validateReturnInspection(makeItem(), "   ")).toBe(true);
  });

  it("does not depend on item fields", () => {
    expect(validateReturnInspection(makeItem({ isFragile: true, zone: "Z" }), "changed mind")).toBe(true);
  });
});

describe("determineReturnRestockDisposition", () => {
  it("throws when the item is missing", () => {
    expect(() => determineReturnRestockDisposition(null as unknown as WarehouseItem, "defective")).toThrow(
      "Item and return reason required",
    );
  });

  it("throws when the item is undefined", () => {
    expect(() => determineReturnRestockDisposition(undefined as unknown as WarehouseItem, "defective")).toThrow(
      "Item and return reason required",
    );
  });

  it("throws when the return reason is an empty string", () => {
    expect(() => determineReturnRestockDisposition(makeItem(), "")).toThrow("Item and return reason required");
  });

  it("throws when the return reason is null", () => {
    expect(() => determineReturnRestockDisposition(makeItem(), null as unknown as string)).toThrow(
      "Item and return reason required",
    );
  });

  it("returns 'dispose' for a biohazard return", () => {
    expect(determineReturnRestockDisposition(makeItem(), "biohazard")).toBe("dispose");
  });

  it("returns 'dispose' for a contaminated return", () => {
    expect(determineReturnRestockDisposition(makeItem(), "contaminated")).toBe("dispose");
  });

  it("returns 'dispose' over 'refurbish' when the reason is both defective and contaminated", () => {
    expect(determineReturnRestockDisposition(makeItem(), "defective and contaminated")).toBe("dispose");
  });

  it("returns 'refurbish' for an opened return", () => {
    expect(determineReturnRestockDisposition(makeItem(), "opened box")).toBe("refurbish");
  });

  it("returns 'refurbish' for a defective return", () => {
    expect(determineReturnRestockDisposition(makeItem(), "defective")).toBe("refurbish");
  });

  it("matches the refurbish keywords case-insensitively", () => {
    expect(determineReturnRestockDisposition(makeItem(), "OPENED")).toBe("refurbish");
    expect(determineReturnRestockDisposition(makeItem(), "Defective")).toBe("refurbish");
  });

  it("returns 'restock' for a return without any keyword", () => {
    expect(determineReturnRestockDisposition(makeItem(), "changed mind")).toBe("restock");
  });

  it("returns 'restock' for a whitespace-only reason", () => {
    expect(determineReturnRestockDisposition(makeItem(), "   ")).toBe("restock");
  });

  it("matches the dispose keywords case-insensitively", () => {
    expect(determineReturnRestockDisposition(makeItem(), "BIOHAZARD")).toBe("dispose");
  });
});

describe("calculateReturnProcessingFee", () => {
  it("throws when the item is missing", () => {
    expect(() => calculateReturnProcessingFee(null as unknown as WarehouseItem, "restock")).toThrow(
      "Item and disposition required",
    );
  });

  it("throws when the item is undefined", () => {
    expect(() => calculateReturnProcessingFee(undefined as unknown as WarehouseItem, "restock")).toThrow(
      "Item and disposition required",
    );
  });

  it("throws when the disposition is an empty string", () => {
    expect(() => calculateReturnProcessingFee(makeItem(), "")).toThrow("Item and disposition required");
  });

  it("throws when the disposition is null", () => {
    expect(() => calculateReturnProcessingFee(makeItem(), null as unknown as string)).toThrow(
      "Item and disposition required",
    );
  });

  it("charges 5.00 for 'restock'", () => {
    expect(calculateReturnProcessingFee(makeItem(), "restock")).toBe(5);
  });

  it("charges 15.00 for 'refurbish'", () => {
    expect(calculateReturnProcessingFee(makeItem(), "refurbish")).toBe(15);
  });

  it("charges 25.00 for 'dispose'", () => {
    expect(calculateReturnProcessingFee(makeItem(), "dispose")).toBe(25);
  });

  it("charges the default 10.00 for an unknown disposition", () => {
    expect(calculateReturnProcessingFee(makeItem(), "donate")).toBe(10);
  });

  it("treats disposition matching as case-sensitive, so 'Restock' uses the default fee", () => {
    expect(calculateReturnProcessingFee(makeItem(), "Restock")).toBe(10);
    expect(calculateReturnProcessingFee(makeItem(), "DISPOSE")).toBe(10);
  });

  it("does not vary the fee with item weight or volume", () => {
    expect(calculateReturnProcessingFee(makeItem({ weightKg: 500, volumeCubicMeters: 9 }), "restock")).toBe(5);
  });

  it("returns the fee for a disposition produced by determineReturnRestockDisposition", () => {
    const item = makeItem();
    const disposition = determineReturnRestockDisposition(item, "opened");
    expect(calculateReturnProcessingFee(item, disposition)).toBe(15);
  });
});
