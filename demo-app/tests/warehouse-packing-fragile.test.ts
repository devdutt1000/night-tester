import { describe, it, expect } from "vitest";
import {
  requiresFragileHandling,
  validateFragileBoxRequirements,
  selectPaddingMaterial,
} from "../src/warehouse-packing-fragile.js";
import type { WarehouseItem, PackingBox } from "../src/warehouse-types.js";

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

function box(overrides: Partial<PackingBox> = {}): PackingBox {
  return {
    boxId: "BOX-1",
    name: "Medium",
    lengthCm: 100,
    widthCm: 100,
    heightCm: 100,
    maxWeightKg: 50,
    cost: 2.5,
    ...overrides,
  };
}

describe("requiresFragileHandling", () => {
  it("throws when the items list is null or undefined", () => {
    expect(() => requiresFragileHandling(null as unknown as WarehouseItem[])).toThrow(
      "Items list required",
    );
    expect(() => requiresFragileHandling(undefined as unknown as WarehouseItem[])).toThrow(
      "Items list required",
    );
  });

  it("returns false for an empty list", () => {
    expect(requiresFragileHandling([])).toBe(false);
  });

  it("returns false when no item is fragile", () => {
    expect(requiresFragileHandling([item(), item({ sku: "SKU-2" })])).toBe(false);
  });

  it("returns true when a single item is fragile", () => {
    expect(requiresFragileHandling([item({ isFragile: true })])).toBe(true);
  });

  it("returns true when fragile items are mixed with non-fragile ones", () => {
    expect(
      requiresFragileHandling([item(), item({ sku: "SKU-2", isFragile: true }), item({ sku: "SKU-3" })]),
    ).toBe(true);
  });
});

describe("validateFragileBoxRequirements", () => {
  it("throws when items is null or undefined", () => {
    expect(() =>
      validateFragileBoxRequirements(null as unknown as WarehouseItem[], box()),
    ).toThrow("Items and box required");
    expect(() =>
      validateFragileBoxRequirements(undefined as unknown as WarehouseItem[], box()),
    ).toThrow("Items and box required");
  });

  it("throws when box is null or undefined", () => {
    expect(() => validateFragileBoxRequirements([item()], null as unknown as PackingBox)).toThrow(
      "Items and box required",
    );
    expect(() =>
      validateFragileBoxRequirements([item()], undefined as unknown as PackingBox),
    ).toThrow("Items and box required");
  });

  it("returns true for an empty item list", () => {
    expect(validateFragileBoxRequirements([], box())).toBe(true);
  });

  it("returns true without any volume check when no item is fragile", () => {
    const huge = [item({ volumeCubicMeters: 5, quantity: 10 })];
    expect(validateFragileBoxRequirements(huge, box({ lengthCm: 10, widthCm: 10, heightCm: 10 }))).toBe(
      true,
    );
  });

  it("returns true when fragile total volume is well within 75% of the box", () => {
    expect(validateFragileBoxRequirements([item({ isFragile: true, volumeCubicMeters: 0.5 })], box())).toBe(
      true,
    );
  });

  it("returns true when fragile total volume is exactly 75% of the box", () => {
    // Box is 1.0 m³; 75% threshold is 0.75 m³ and the check is strictly greater-than.
    expect(validateFragileBoxRequirements([item({ isFragile: true, volumeCubicMeters: 0.75 })], box())).toBe(
      true,
    );
  });

  it("returns false when fragile total volume exceeds 75% of the box", () => {
    expect(validateFragileBoxRequirements([item({ isFragile: true, volumeCubicMeters: 0.8 })], box())).toBe(
      false,
    );
  });

  it("multiplies item volume by quantity when summing", () => {
    // 0.25 m³ × 2 = 0.5 m³ (fits); 0.25 m³ × 4 = 1.0 m³ (does not fit).
    expect(
      validateFragileBoxRequirements(
        [item({ isFragile: true, volumeCubicMeters: 0.25, quantity: 2 })],
        box(),
      ),
    ).toBe(true);
    expect(
      validateFragileBoxRequirements(
        [item({ isFragile: true, volumeCubicMeters: 0.25, quantity: 4 })],
        box(),
      ),
    ).toBe(false);
  });

  it("uses the non-cubic box dimensions (cm³ converted to m³)", () => {
    // 50 × 40 × 30 cm = 0.06 m³; 75% threshold is 0.045 m³.
    const b = box({ lengthCm: 50, widthCm: 40, heightCm: 30 });
    expect(validateFragileBoxRequirements([item({ isFragile: true, volumeCubicMeters: 0.04 })], b)).toBe(
      true,
    );
    expect(validateFragileBoxRequirements([item({ isFragile: true, volumeCubicMeters: 0.05 })], b)).toBe(
      false,
    );
  });

  it("counts non-fragile item volume toward the total when a fragile item is present", () => {
    // Fragile 0.5 m³ alone fits, but adding a non-fragile 0.3 m³ item gives 0.8 m³ > 0.75 m³.
    const items = [
      item({ isFragile: true, volumeCubicMeters: 0.5 }),
      item({ sku: "SKU-2", isFragile: false, volumeCubicMeters: 0.3 }),
    ];
    expect(validateFragileBoxRequirements(items, box())).toBe(false);
  });
});

describe("selectPaddingMaterial", () => {
  it("throws when items is null or undefined", () => {
    expect(() => selectPaddingMaterial(null as unknown as WarehouseItem[])).toThrow("Items required");
    expect(() => selectPaddingMaterial(undefined as unknown as WarehouseItem[])).toThrow(
      "Items required",
    );
  });

  it("returns StandardAirPillows for an empty list", () => {
    expect(selectPaddingMaterial([])).toBe("StandardAirPillows");
  });

  it("returns HeavyDutyBubbleWrap when any item is fragile, regardless of weight", () => {
    expect(selectPaddingMaterial([item({ isFragile: true, weightKg: 0.1 })])).toBe("HeavyDutyBubbleWrap");
    expect(selectPaddingMaterial([item({ isFragile: true, weightKg: 100, quantity: 10 })])).toBe(
      "HeavyDutyBubbleWrap",
    );
  });

  it("returns CorrugatedPaperPads when non-fragile total weight exceeds 20 kg", () => {
    // 10 kg × 3 = 30 kg > 20 kg
    expect(selectPaddingMaterial([item({ weightKg: 10, quantity: 3 })])).toBe("CorrugatedPaperPads");
  });

  it("returns StandardAirPillows when total weight is exactly 20 kg", () => {
    // 10 kg × 2 = 20 kg; the check is strictly greater-than.
    expect(selectPaddingMaterial([item({ weightKg: 10, quantity: 2 })])).toBe("StandardAirPillows");
  });

  it("returns StandardAirPillows for light non-fragile items", () => {
    expect(selectPaddingMaterial([item({ weightKg: 2, quantity: 1 }), item({ sku: "SKU-2", weightKg: 3 })])).toBe(
      "StandardAirPillows",
    );
  });

  it("sums weight across items before comparing to 20 kg", () => {
    // 12 kg + 9 kg = 21 kg > 20 kg, though each item alone is under the limit.
    const items = [item({ weightKg: 12 }), item({ sku: "SKU-2", weightKg: 9 })];
    expect(selectPaddingMaterial(items)).toBe("CorrugatedPaperPads");
  });
});
