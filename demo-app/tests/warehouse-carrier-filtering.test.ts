import { describe, it, expect } from "vitest";
import {
  filterCarriersByServiceLevel,
  sortCarriersByRate,
  validateCarrierAvailability,
} from "../src/warehouse-carrier-filtering.js";
import type { CarrierOption } from "../src/warehouse-types.js";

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

describe("filterCarriersByServiceLevel", () => {
  it("throws when the carriers list is null", () => {
    expect(() =>
      filterCarriersByServiceLevel(null as unknown as CarrierOption[], "standard")
    ).toThrow("Carriers list required");
  });

  it("throws when the carriers list is undefined", () => {
    expect(() =>
      filterCarriersByServiceLevel(undefined as unknown as CarrierOption[], "express")
    ).toThrow("Carriers list required");
  });

  it("returns an empty array for an empty list", () => {
    expect(filterCarriersByServiceLevel([], "freight")).toEqual([]);
  });

  it("returns only carriers matching the requested service level", () => {
    const carriers = [
      makeCarrier({ carrierId: "a", serviceLevel: "standard" }),
      makeCarrier({ carrierId: "b", serviceLevel: "express" }),
      makeCarrier({ carrierId: "c", serviceLevel: "freight" }),
      makeCarrier({ carrierId: "d", serviceLevel: "express" }),
    ];
    const result = filterCarriersByServiceLevel(carriers, "express");
    expect(result.map(c => c.carrierId)).toEqual(["b", "d"]);
  });

  it("returns an empty array when no carrier matches the service level", () => {
    const carriers = [makeCarrier({ serviceLevel: "standard" })];
    expect(filterCarriersByServiceLevel(carriers, "freight")).toEqual([]);
  });

  it("returns a new array and does not mutate the input", () => {
    const carriers = [
      makeCarrier({ carrierId: "a", serviceLevel: "standard" }),
      makeCarrier({ carrierId: "b", serviceLevel: "freight" }),
    ];
    const snapshot = [...carriers];
    const result = filterCarriersByServiceLevel(carriers, "standard");
    expect(result).not.toBe(carriers);
    expect(carriers).toEqual(snapshot);
    expect(carriers).toHaveLength(2);
  });

  it("keeps the original object references for matched carriers", () => {
    const match = makeCarrier({ carrierId: "a", serviceLevel: "standard" });
    const result = filterCarriersByServiceLevel([match], "standard");
    expect(result[0]).toBe(match);
  });
});

describe("sortCarriersByRate", () => {
  it("throws when the carriers list is null", () => {
    expect(() => sortCarriersByRate(null as unknown as CarrierOption[])).toThrow(
      "Carriers required"
    );
  });

  it("throws when the carriers list is undefined", () => {
    expect(() => sortCarriersByRate(undefined as unknown as CarrierOption[])).toThrow(
      "Carriers required"
    );
  });

  it("returns an empty array for an empty list", () => {
    expect(sortCarriersByRate([])).toEqual([]);
  });

  it("returns a single carrier unchanged", () => {
    const carrier = makeCarrier({ carrierId: "solo", baseRate: 42 });
    const result = sortCarriersByRate([carrier]);
    expect(result).toEqual([carrier]);
  });

  it("sorts carriers by baseRate ascending", () => {
    const carriers = [
      makeCarrier({ carrierId: "high", baseRate: 30 }),
      makeCarrier({ carrierId: "low", baseRate: 5 }),
      makeCarrier({ carrierId: "mid", baseRate: 15 }),
    ];
    const result = sortCarriersByRate(carriers);
    expect(result.map(c => c.carrierId)).toEqual(["low", "mid", "high"]);
  });

  it("places zero-rate carriers before positive-rate carriers", () => {
    const carriers = [
      makeCarrier({ carrierId: "paid", baseRate: 1 }),
      makeCarrier({ carrierId: "free", baseRate: 0 }),
    ];
    const result = sortCarriersByRate(carriers);
    expect(result.map(c => c.carrierId)).toEqual(["free", "paid"]);
  });

  it("does not mutate the input array", () => {
    const carriers = [
      makeCarrier({ carrierId: "b", baseRate: 20 }),
      makeCarrier({ carrierId: "a", baseRate: 10 }),
    ];
    const originalOrder = carriers.map(c => c.carrierId);
    const result = sortCarriersByRate(carriers);
    expect(result).not.toBe(carriers);
    expect(carriers.map(c => c.carrierId)).toEqual(originalOrder);
  });
});

describe("validateCarrierAvailability", () => {
  it("throws when the carrier is null", () => {
    expect(() => validateCarrierAvailability(null as unknown as CarrierOption)).toThrow(
      "Carrier required"
    );
  });

  it("throws when the carrier is undefined", () => {
    expect(() => validateCarrierAvailability(undefined as unknown as CarrierOption)).toThrow(
      "Carrier required"
    );
  });

  it("returns true for a valid carrier", () => {
    expect(validateCarrierAvailability(makeCarrier())).toBe(true);
  });

  it("returns false when carrierId is empty", () => {
    expect(validateCarrierAvailability(makeCarrier({ carrierId: "" }))).toBe(false);
  });

  it("returns false when carrierId is only whitespace", () => {
    expect(validateCarrierAvailability(makeCarrier({ carrierId: "   " }))).toBe(false);
  });

  it("returns false when carrierId is undefined at runtime", () => {
    const carrier = makeCarrier();
    (carrier as { carrierId: unknown }).carrierId = undefined;
    expect(validateCarrierAvailability(carrier)).toBe(false);
  });

  it("returns true when carrierId has surrounding whitespace around a value", () => {
    expect(validateCarrierAvailability(makeCarrier({ carrierId: "  c-9  " }))).toBe(true);
  });

  it("returns false when baseRate is negative", () => {
    expect(validateCarrierAvailability(makeCarrier({ baseRate: -0.01 }))).toBe(false);
  });

  it("returns true when baseRate is exactly zero", () => {
    expect(validateCarrierAvailability(makeCarrier({ baseRate: 0 }))).toBe(true);
  });

  it("returns true regardless of serviceLevel and maxWeightKg when the id and rate are valid", () => {
    expect(
      validateCarrierAvailability(makeCarrier({ serviceLevel: "freight", maxWeightKg: 0 }))
    ).toBe(true);
  });
});
