import { describe, it, expect } from "vitest";
import {
  selectBestCarrier,
  calculateCarrierRate,
  validateCarrierWeightLimit,
} from "../src/warehouse-carrier-selection.js";
import type { CarrierOption, WarehouseItem } from "../src/warehouse-types.js";

function makeCarrier(overrides: Partial<CarrierOption> = {}): CarrierOption {
  return {
    carrierId: "c-1",
    name: "Carrier One",
    maxWeightKg: 100,
    serviceLevel: "standard",
    baseRate: 10,
    ...overrides,
  };
}

function makeItem(overrides: Partial<WarehouseItem> = {}): WarehouseItem {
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

describe("selectBestCarrier", () => {
  it("throws when the items list is null", () => {
    expect(() =>
      selectBestCarrier(null as unknown as WarehouseItem[], [makeCarrier()], false)
    ).toThrow("Items required");
  });

  it("throws when the items list is undefined", () => {
    expect(() =>
      selectBestCarrier(undefined as unknown as WarehouseItem[], [makeCarrier()], false)
    ).toThrow("Items required");
  });

  it("throws when the items list is empty", () => {
    expect(() => selectBestCarrier([], [makeCarrier()], false)).toThrow("Items required");
  });

  it("throws when the carriers list is null", () => {
    expect(() =>
      selectBestCarrier([makeItem()], null as unknown as CarrierOption[], false)
    ).toThrow("Carriers list required");
  });

  it("throws when the carriers list is undefined", () => {
    expect(() =>
      selectBestCarrier([makeItem()], undefined as unknown as CarrierOption[], false)
    ).toThrow("Carriers list required");
  });

  it("throws when the carriers list is empty", () => {
    expect(() => selectBestCarrier([makeItem()], [], false)).toThrow("Carriers list required");
  });

  it("checks items before carriers when both are missing", () => {
    expect(() => selectBestCarrier([], [], false)).toThrow("Items required");
  });

  it("selects the cheapest standard carrier for a non-express request", () => {
    const carriers = [
      makeCarrier({ carrierId: "std-pricey", serviceLevel: "standard", baseRate: 20 }),
      makeCarrier({ carrierId: "std-cheap", serviceLevel: "standard", baseRate: 5 }),
      makeCarrier({ carrierId: "exp-cheapest", serviceLevel: "express", baseRate: 1 }),
    ];
    const result = selectBestCarrier([makeItem()], carriers, false);
    expect(result.carrierId).toBe("std-cheap");
  });

  it("selects the cheapest express carrier for an express request", () => {
    const carriers = [
      makeCarrier({ carrierId: "std-cheapest", serviceLevel: "standard", baseRate: 1 }),
      makeCarrier({ carrierId: "exp-pricey", serviceLevel: "express", baseRate: 30 }),
      makeCarrier({ carrierId: "exp-cheap", serviceLevel: "express", baseRate: 12 }),
    ];
    const result = selectBestCarrier([makeItem()], carriers, true);
    expect(result.carrierId).toBe("exp-cheap");
  });

  it("returns the carrier object from the input list", () => {
    const carrier = makeCarrier({ carrierId: "only", serviceLevel: "standard" });
    const result = selectBestCarrier([makeItem()], [carrier], false);
    expect(result).toBe(carrier);
  });

  it("sums weightKg times quantity across all items to get total weight", () => {
    // Total = 4*2 + 3*5 = 23 kg. A carrier limited to 22 kg must be excluded.
    const items = [
      makeItem({ sku: "a", weightKg: 4, quantity: 2 }),
      makeItem({ sku: "b", weightKg: 3, quantity: 5 }),
    ];
    const carriers = [
      makeCarrier({ carrierId: "too-small", maxWeightKg: 22, baseRate: 1 }),
      makeCarrier({ carrierId: "fits", maxWeightKg: 23, baseRate: 50 }),
    ];
    const result = selectBestCarrier(items, carriers, false);
    expect(result.carrierId).toBe("fits");
  });

  it("treats a carrier whose maxWeightKg equals the total weight as eligible", () => {
    const items = [makeItem({ weightKg: 10, quantity: 1 })];
    const carrier = makeCarrier({ carrierId: "exact", maxWeightKg: 10, serviceLevel: "standard" });
    expect(selectBestCarrier(items, [carrier], false).carrierId).toBe("exact");
  });

  it("excludes a standard carrier from an express request when an express carrier exists", () => {
    const carriers = [
      makeCarrier({ carrierId: "std", serviceLevel: "standard", baseRate: 1 }),
      makeCarrier({ carrierId: "exp", serviceLevel: "express", baseRate: 99 }),
    ];
    expect(selectBestCarrier([makeItem()], carriers, true).carrierId).toBe("exp");
  });

  it("does not pick a freight carrier for a standard request when a standard carrier is eligible", () => {
    const carriers = [
      makeCarrier({ carrierId: "freight", serviceLevel: "freight", baseRate: 1 }),
      makeCarrier({ carrierId: "std", serviceLevel: "standard", baseRate: 50 }),
    ];
    expect(selectBestCarrier([makeItem()], carriers, false).carrierId).toBe("std");
  });

  it("falls back to a freight carrier for an express request when no express carrier is eligible", () => {
    const carriers = [
      makeCarrier({ carrierId: "freight", serviceLevel: "freight", baseRate: 1 }),
      makeCarrier({ carrierId: "std", serviceLevel: "standard", baseRate: 50 }),
    ];
    expect(selectBestCarrier([makeItem()], carriers, true).carrierId).toBe("freight");
  });

  it("excludes eligible-service carriers that cannot carry the total weight", () => {
    const items = [makeItem({ weightKg: 50, quantity: 1 })];
    const carriers = [
      makeCarrier({ carrierId: "std-light", serviceLevel: "standard", maxWeightKg: 20, baseRate: 1 }),
      makeCarrier({ carrierId: "std-heavy", serviceLevel: "standard", maxWeightKg: 60, baseRate: 40 }),
    ];
    expect(selectBestCarrier(items, carriers, false).carrierId).toBe("std-heavy");
  });

  it("falls back to the cheapest weight-capable carrier when no carrier matches the service level", () => {
    const carriers = [
      makeCarrier({ carrierId: "std-pricey", serviceLevel: "standard", baseRate: 30 }),
      makeCarrier({ carrierId: "std-cheap", serviceLevel: "standard", baseRate: 8 }),
    ];
    // Express requested, but only standard carriers exist: fallback applies.
    expect(selectBestCarrier([makeItem()], carriers, true).carrierId).toBe("std-cheap");
  });

  it("falls back to a freight carrier when only freight carriers support the weight", () => {
    const carriers = [
      makeCarrier({ carrierId: "freight-big", serviceLevel: "freight", maxWeightKg: 500, baseRate: 70 }),
      makeCarrier({ carrierId: "freight-cheap", serviceLevel: "freight", maxWeightKg: 500, baseRate: 60 }),
      makeCarrier({ carrierId: "std-small", serviceLevel: "standard", maxWeightKg: 5, baseRate: 1 }),
    ];
    const items = [makeItem({ weightKg: 100, quantity: 1 })];
    expect(selectBestCarrier(items, carriers, false).carrierId).toBe("freight-cheap");
  });

  it("fallback ignores weight-incapable carriers of any service level", () => {
    const items = [makeItem({ weightKg: 40, quantity: 1 })];
    const carriers = [
      makeCarrier({ carrierId: "exp-too-light", serviceLevel: "express", maxWeightKg: 10, baseRate: 1 }),
      makeCarrier({ carrierId: "std-ok", serviceLevel: "standard", maxWeightKg: 50, baseRate: 25 }),
    ];
    expect(selectBestCarrier(items, carriers, true).carrierId).toBe("std-ok");
  });

  it("throws when no carrier supports the total weight, even after fallback", () => {
    const items = [makeItem({ weightKg: 200, quantity: 1 })];
    const carriers = [
      makeCarrier({ carrierId: "std", serviceLevel: "standard", maxWeightKg: 100 }),
      makeCarrier({ carrierId: "exp", serviceLevel: "express", maxWeightKg: 150 }),
    ];
    expect(() => selectBestCarrier(items, carriers, false)).toThrow(
      "No carrier found supporting total weight"
    );
    expect(() => selectBestCarrier(items, carriers, true)).toThrow(
      "No carrier found supporting total weight"
    );
  });

  it("throws when the total weight exceeds a carrier limit by a fraction of a kilogram", () => {
    const items = [makeItem({ weightKg: 10.01, quantity: 1 })];
    const carriers = [makeCarrier({ maxWeightKg: 10, serviceLevel: "standard" })];
    expect(() => selectBestCarrier(items, carriers, false)).toThrow(
      "No carrier found supporting total weight"
    );
  });

  it("treats zero total weight as supported by any carrier with a non-negative limit", () => {
    const items = [makeItem({ weightKg: 0, quantity: 3 })];
    const carrier = makeCarrier({ carrierId: "zero", maxWeightKg: 0, serviceLevel: "standard", baseRate: 4 });
    expect(selectBestCarrier(items, [carrier], false).carrierId).toBe("zero");
  });

  it("keeps the first carrier in input order when baseRates tie", () => {
    const carriers = [
      makeCarrier({ carrierId: "first", serviceLevel: "standard", baseRate: 7 }),
      makeCarrier({ carrierId: "second", serviceLevel: "standard", baseRate: 7 }),
    ];
    expect(selectBestCarrier([makeItem()], carriers, false).carrierId).toBe("first");
  });

  it("does not reorder or mutate the input carriers array", () => {
    const carriers = [
      makeCarrier({ carrierId: "a", serviceLevel: "standard", baseRate: 30 }),
      makeCarrier({ carrierId: "b", serviceLevel: "standard", baseRate: 5 }),
    ];
    selectBestCarrier([makeItem()], carriers, false);
    expect(carriers.map(c => c.carrierId)).toEqual(["a", "b"]);
  });
});

describe("calculateCarrierRate", () => {
  it("throws when the carrier is null", () => {
    expect(() => calculateCarrierRate(null as unknown as CarrierOption, 5)).toThrow(
      "Carrier required"
    );
  });

  it("throws when the carrier is undefined", () => {
    expect(() => calculateCarrierRate(undefined as unknown as CarrierOption, 5)).toThrow(
      "Carrier required"
    );
  });

  it("throws when the weight is negative", () => {
    expect(() => calculateCarrierRate(makeCarrier(), -1)).toThrow("Weight cannot be negative");
  });

  it("accepts a weight of exactly zero", () => {
    expect(calculateCarrierRate(makeCarrier({ baseRate: 10 }), 0)).toBe(10);
  });

  it("adds 1.5 per kilogram to the base rate", () => {
    expect(calculateCarrierRate(makeCarrier({ baseRate: 5 }), 2)).toBe(8);
  });

  it("returns the base rate alone when base rate is zero and weight is zero", () => {
    expect(calculateCarrierRate(makeCarrier({ baseRate: 0 }), 0)).toBe(0);
  });

  it("rounds the result to two decimal places (rounds down below half a cent)", () => {
    // 0.126 * 100 = 12.6 -> rounds to 13 -> 0.13
    expect(calculateCarrierRate(makeCarrier({ baseRate: 0.126 }), 0)).toBe(0.13);
  });

  it("rounds a fractional weight contribution to two decimal places", () => {
    // 10 + 1.001 * 1.5 = 11.5015 -> 1150.15 -> 1150 -> 11.5
    expect(calculateCarrierRate(makeCarrier({ baseRate: 10 }), 1.001)).toBe(11.5);
  });

  it("does not throw for a zero-rated carrier with a positive weight", () => {
    expect(calculateCarrierRate(makeCarrier({ baseRate: 0 }), 4)).toBe(6);
  });
});

describe("validateCarrierWeightLimit", () => {
  it("throws when the carrier is null", () => {
    expect(() => validateCarrierWeightLimit(null as unknown as CarrierOption, 5)).toThrow(
      "Carrier required"
    );
  });

  it("throws when the carrier is undefined", () => {
    expect(() => validateCarrierWeightLimit(undefined as unknown as CarrierOption, 5)).toThrow(
      "Carrier required"
    );
  });

  it("throws when the total weight is negative", () => {
    expect(() => validateCarrierWeightLimit(makeCarrier(), -0.5)).toThrow(
      "Weight cannot be negative"
    );
  });

  it("returns true when the total weight is below the carrier limit", () => {
    expect(validateCarrierWeightLimit(makeCarrier({ maxWeightKg: 100 }), 50)).toBe(true);
  });

  it("returns true when the total weight equals the carrier limit (inclusive bound)", () => {
    expect(validateCarrierWeightLimit(makeCarrier({ maxWeightKg: 100 }), 100)).toBe(true);
  });

  it("returns false when the total weight exceeds the carrier limit", () => {
    expect(validateCarrierWeightLimit(makeCarrier({ maxWeightKg: 100 }), 100.01)).toBe(false);
  });

  it("returns true for zero weight against a zero limit", () => {
    expect(validateCarrierWeightLimit(makeCarrier({ maxWeightKg: 0 }), 0)).toBe(true);
  });

  it("returns false for a positive weight against a zero limit", () => {
    expect(validateCarrierWeightLimit(makeCarrier({ maxWeightKg: 0 }), 0.01)).toBe(false);
  });

  it("ignores service level and base rate", () => {
    const carrier = makeCarrier({ serviceLevel: "freight", baseRate: 999, maxWeightKg: 20 });
    expect(validateCarrierWeightLimit(carrier, 20)).toBe(true);
  });
});
