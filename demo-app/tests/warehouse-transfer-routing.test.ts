import { describe, it, expect } from "vitest";
import {
  validateTransferRoute,
  estimateTransferTransitDays,
  validateTransferPalletLimit,
} from "../src/warehouse-transfer-routing.js";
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

describe("validateTransferRoute", () => {
  it("throws when the source warehouse ID is empty", () => {
    expect(() => validateTransferRoute("", "WH-2")).toThrow(
      "Source and target warehouse IDs required",
    );
  });

  it("throws when the target warehouse ID is empty", () => {
    expect(() => validateTransferRoute("WH-1", "")).toThrow(
      "Source and target warehouse IDs required",
    );
  });

  it("throws when both IDs are empty", () => {
    expect(() => validateTransferRoute("", "")).toThrow(
      "Source and target warehouse IDs required",
    );
  });

  it("returns false when source and target are the same warehouse", () => {
    expect(validateTransferRoute("WH-1", "WH-1")).toBe(false);
  });

  it("returns true for two distinct warehouses", () => {
    expect(validateTransferRoute("WH-1", "WH-2")).toBe(true);
  });

  it("treats IDs differing only by case as distinct", () => {
    expect(validateTransferRoute("wh-1", "WH-1")).toBe(true);
  });
});

describe("estimateTransferTransitDays", () => {
  it("throws when the source zone is empty", () => {
    expect(() => estimateTransferTransitDays("", "B")).toThrow(
      "Source and target zones required",
    );
  });

  it("throws when the target zone is empty", () => {
    expect(() => estimateTransferTransitDays("A", "")).toThrow(
      "Source and target zones required",
    );
  });

  it("returns 1 day when zones share the same prefix letter", () => {
    expect(estimateTransferTransitDays("A1", "A2")).toBe(1);
  });

  it("compares prefixes case-insensitively", () => {
    expect(estimateTransferTransitDays("a1", "A9")).toBe(1);
  });

  it("returns 1 day for identical single-character zones", () => {
    expect(estimateTransferTransitDays("B", "B")).toBe(1);
  });

  it("returns 3 days for cross-building zones with different prefixes", () => {
    expect(estimateTransferTransitDays("A1", "B1")).toBe(3);
  });

  it("only considers the first character of each zone", () => {
    expect(estimateTransferTransitDays("AB", "AC")).toBe(1);
    expect(estimateTransferTransitDays("AB", "BA")).toBe(3);
  });
});

describe("validateTransferPalletLimit", () => {
  it("throws when items are missing", () => {
    expect(() =>
      validateTransferPalletLimit(null as unknown as WarehouseItem[], 5),
    ).toThrow("Items required");
  });

  it("throws when max pallets is zero", () => {
    expect(() => validateTransferPalletLimit([item()], 0)).toThrow(
      "Max pallets must be positive",
    );
  });

  it("throws when max pallets is negative", () => {
    expect(() => validateTransferPalletLimit([item()], -2)).toThrow(
      "Max pallets must be positive",
    );
  });

  it("returns true for an empty item list", () => {
    expect(validateTransferPalletLimit([], 1)).toBe(true);
  });

  it("returns true when volume exactly fills the allowed pallets", () => {
    // 1.5 m3 -> exactly 1 pallet
    expect(
      validateTransferPalletLimit([item({ volumeCubicMeters: 1.5 })], 1),
    ).toBe(true);
  });

  it("returns false when volume exceeds the allowed pallets by a fraction", () => {
    // 1.6 m3 -> ceil(1.067) = 2 pallets
    expect(
      validateTransferPalletLimit([item({ volumeCubicMeters: 1.6 })], 1),
    ).toBe(false);
  });

  it("multiplies volume by quantity", () => {
    // 0.5 m3 x 3 = 1.5 m3 -> 1 pallet
    expect(
      validateTransferPalletLimit(
        [item({ volumeCubicMeters: 0.5, quantity: 3 })],
        1,
      ),
    ).toBe(true);
  });

  it("sums volume across items before rounding up pallets", () => {
    // 0.9 + 0.9 = 1.8 m3 -> 2 pallets
    const items = [
      item({ volumeCubicMeters: 0.9 }),
      item({ volumeCubicMeters: 0.9 }),
    ];
    expect(validateTransferPalletLimit(items, 1)).toBe(false);
    expect(validateTransferPalletLimit(items, 2)).toBe(true);
  });

  it("counts a small non-zero volume as one full pallet", () => {
    expect(
      validateTransferPalletLimit([item({ volumeCubicMeters: 0.01 })], 1),
    ).toBe(true);
  });

  it("returns true when all items have zero volume", () => {
    const items = [
      item({ volumeCubicMeters: 0 }),
      item({ volumeCubicMeters: 0, quantity: 10 }),
    ];
    expect(validateTransferPalletLimit(items, 1)).toBe(true);
  });
});
