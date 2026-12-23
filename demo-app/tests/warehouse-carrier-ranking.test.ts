import { describe, it, expect } from "vitest";
import {
  rankCarriersByPerformance,
  validateCarrierSLA,
} from "../src/warehouse-carrier-ranking.js";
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

describe("rankCarriersByPerformance", () => {
  it("throws when the carriers list is null", () => {
    expect(() =>
      rankCarriersByPerformance(null as unknown as CarrierOption[])
    ).toThrow("Carriers required");
  });

  it("throws when the carriers list is undefined", () => {
    expect(() =>
      rankCarriersByPerformance(undefined as unknown as CarrierOption[])
    ).toThrow("Carriers required");
  });

  it("returns an empty array for an empty list", () => {
    expect(rankCarriersByPerformance([])).toEqual([]);
  });

  it("returns a single carrier unchanged", () => {
    const carrier = makeCarrier({ carrierId: "solo" });
    const result = rankCarriersByPerformance([carrier]);
    expect(result).toEqual([carrier]);
  });

  it("orders express before standard before freight", () => {
    const carriers = [
      makeCarrier({ carrierId: "f", serviceLevel: "freight" }),
      makeCarrier({ carrierId: "s", serviceLevel: "standard" }),
      makeCarrier({ carrierId: "e", serviceLevel: "express" }),
    ];
    const result = rankCarriersByPerformance(carriers);
    expect(result.map(c => c.carrierId)).toEqual(["e", "s", "f"]);
  });

  it("ranks an unrecognised service level below freight (default score 50)", () => {
    const carriers = [
      makeCarrier({ carrierId: "unknown", serviceLevel: "teleport" as CarrierOption["serviceLevel"] }),
      makeCarrier({ carrierId: "freight", serviceLevel: "freight" }),
    ];
    const result = rankCarriersByPerformance(carriers);
    expect(result.map(c => c.carrierId)).toEqual(["freight", "unknown"]);
  });

  it("keeps input order for carriers with equal scores", () => {
    const carriers = [
      makeCarrier({ carrierId: "first", serviceLevel: "express" }),
      makeCarrier({ carrierId: "second", serviceLevel: "express" }),
      makeCarrier({ carrierId: "third", serviceLevel: "express" }),
    ];
    const result = rankCarriersByPerformance(carriers);
    expect(result.map(c => c.carrierId)).toEqual(["first", "second", "third"]);
  });

  it("ignores baseRate when ranking", () => {
    const carriers = [
      makeCarrier({ carrierId: "cheap-standard", serviceLevel: "standard", baseRate: 1 }),
      makeCarrier({ carrierId: "pricey-express", serviceLevel: "express", baseRate: 999 }),
    ];
    const result = rankCarriersByPerformance(carriers);
    expect(result.map(c => c.carrierId)).toEqual(["pricey-express", "cheap-standard"]);
  });

  it("returns a new array and does not mutate the input order", () => {
    const carriers = [
      makeCarrier({ carrierId: "f", serviceLevel: "freight" }),
      makeCarrier({ carrierId: "e", serviceLevel: "express" }),
    ];
    const result = rankCarriersByPerformance(carriers);
    expect(result).not.toBe(carriers);
    expect(carriers.map(c => c.carrierId)).toEqual(["f", "e"]);
  });

  it("does not mutate the carrier objects themselves", () => {
    const carrier = makeCarrier({ carrierId: "e", serviceLevel: "express" });
    const snapshot = { ...carrier };
    rankCarriersByPerformance([carrier]);
    expect(carrier).toEqual(snapshot);
  });
});

describe("validateCarrierSLA", () => {
  it("throws when the carrier is null", () => {
    expect(() =>
      validateCarrierSLA(null as unknown as CarrierOption, 50)
    ).toThrow("Carrier required");
  });

  it("throws when the carrier is undefined", () => {
    expect(() =>
      validateCarrierSLA(undefined as unknown as CarrierOption, 50)
    ).toThrow("Carrier required");
  });

  it("throws when maxAllowedRate is negative", () => {
    expect(() =>
      validateCarrierSLA(makeCarrier(), -0.01)
    ).toThrow("Max allowed rate cannot be negative");
  });

  it("does not throw when maxAllowedRate is exactly zero", () => {
    expect(() => validateCarrierSLA(makeCarrier({ baseRate: 0 }), 0)).not.toThrow();
  });

  it("returns true when baseRate is below the maximum", () => {
    expect(validateCarrierSLA(makeCarrier({ baseRate: 5 }), 10)).toBe(true);
  });

  it("returns true when baseRate equals the maximum (inclusive bound)", () => {
    expect(validateCarrierSLA(makeCarrier({ baseRate: 10 }), 10)).toBe(true);
  });

  it("returns false when baseRate exceeds the maximum", () => {
    expect(validateCarrierSLA(makeCarrier({ baseRate: 10.01 }), 10)).toBe(false);
  });

  it("returns true for a zero-rate carrier against a zero maximum", () => {
    expect(validateCarrierSLA(makeCarrier({ baseRate: 0 }), 0)).toBe(true);
  });

  it("returns false for a positive rate against a zero maximum", () => {
    expect(validateCarrierSLA(makeCarrier({ baseRate: 0.01 }), 0)).toBe(false);
  });

  it("ignores service level and weight limits", () => {
    const carrier = makeCarrier({ serviceLevel: "freight", maxWeightKg: 1, baseRate: 20 });
    expect(validateCarrierSLA(carrier, 20)).toBe(true);
  });
});
