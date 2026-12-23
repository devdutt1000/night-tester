import { describe, it, expect } from "vitest";
import {
  calculateCarrierSurcharge,
  validateCarrierSurchargeEligibility,
  getCarrierInsuranceCap,
} from "../src/warehouse-carrier-surcharge.js";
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

describe("calculateCarrierSurcharge", () => {
  it("throws when the carrier is null", () => {
    expect(() =>
      calculateCarrierSurcharge(null as unknown as CarrierOption, false, false)
    ).toThrow("Carrier required");
  });

  it("throws when the carrier is undefined", () => {
    expect(() =>
      calculateCarrierSurcharge(undefined as unknown as CarrierOption, true, true)
    ).toThrow("Carrier required");
  });

  it("returns 0 for a standard carrier with no remote area and no hazmat", () => {
    expect(calculateCarrierSurcharge(makeCarrier(), false, false)).toBe(0);
  });

  it("returns 0 for a freight carrier with no remote area and no hazmat", () => {
    expect(
      calculateCarrierSurcharge(makeCarrier({ serviceLevel: "freight" }), false, false)
    ).toBe(0);
  });

  it("adds 12.50 for a remote area", () => {
    expect(calculateCarrierSurcharge(makeCarrier(), true, false)).toBe(12.5);
  });

  it("adds 12.50 for a remote area with an express carrier", () => {
    expect(
      calculateCarrierSurcharge(makeCarrier({ serviceLevel: "express" }), true, false)
    ).toBe(12.5);
  });

  it("adds 25.00 for hazmat on a freight carrier", () => {
    expect(
      calculateCarrierSurcharge(makeCarrier({ serviceLevel: "freight" }), false, true)
    ).toBe(25);
  });

  it("adds remote and hazmat surcharges together for a freight carrier", () => {
    expect(
      calculateCarrierSurcharge(makeCarrier({ serviceLevel: "freight" }), true, true)
    ).toBe(37.5);
  });

  it("throws for hazmat on a standard carrier", () => {
    expect(() =>
      calculateCarrierSurcharge(makeCarrier({ serviceLevel: "standard" }), false, true)
    ).toThrow("Standard or express carriers do not support hazmat items");
  });

  it("throws for hazmat on an express carrier", () => {
    expect(() =>
      calculateCarrierSurcharge(makeCarrier({ serviceLevel: "express" }), true, true)
    ).toThrow("Standard or express carriers do not support hazmat items");
  });

  it("does not throw for a standard carrier when hazmat is false", () => {
    expect(() =>
      calculateCarrierSurcharge(makeCarrier({ serviceLevel: "standard" }), true, false)
    ).not.toThrow();
  });

  it("ignores baseRate and maxWeightKg when computing the surcharge", () => {
    const carrier = makeCarrier({ serviceLevel: "freight", baseRate: 999, maxWeightKg: 1 });
    expect(calculateCarrierSurcharge(carrier, true, false)).toBe(12.5);
  });

  it("returns a value rounded to two decimal places", () => {
    const result = calculateCarrierSurcharge(makeCarrier({ serviceLevel: "freight" }), true, true);
    expect(Number.isInteger(result * 100)).toBe(true);
  });
});

describe("validateCarrierSurchargeEligibility", () => {
  it("throws when the carrier is null", () => {
    expect(() =>
      validateCarrierSurchargeEligibility(null as unknown as CarrierOption, false)
    ).toThrow("Carrier required");
  });

  it("throws when the carrier is undefined", () => {
    expect(() =>
      validateCarrierSurchargeEligibility(undefined as unknown as CarrierOption, true)
    ).toThrow("Carrier required");
  });

  it("returns true for any carrier when the item is not hazmat", () => {
    expect(validateCarrierSurchargeEligibility(makeCarrier({ serviceLevel: "standard" }), false)).toBe(true);
    expect(validateCarrierSurchargeEligibility(makeCarrier({ serviceLevel: "express" }), false)).toBe(true);
    expect(validateCarrierSurchargeEligibility(makeCarrier({ serviceLevel: "freight" }), false)).toBe(true);
  });

  it("returns true for a freight carrier with a hazmat item", () => {
    expect(
      validateCarrierSurchargeEligibility(makeCarrier({ serviceLevel: "freight" }), true)
    ).toBe(true);
  });

  it("returns false for a standard carrier with a hazmat item", () => {
    expect(
      validateCarrierSurchargeEligibility(makeCarrier({ serviceLevel: "standard" }), true)
    ).toBe(false);
  });

  it("returns false for an express carrier with a hazmat item", () => {
    expect(
      validateCarrierSurchargeEligibility(makeCarrier({ serviceLevel: "express" }), true)
    ).toBe(false);
  });
});

describe("getCarrierInsuranceCap", () => {
  it("throws when the carrier is null", () => {
    expect(() => getCarrierInsuranceCap(null as unknown as CarrierOption)).toThrow(
      "Carrier required"
    );
  });

  it("throws when the carrier is undefined", () => {
    expect(() => getCarrierInsuranceCap(undefined as unknown as CarrierOption)).toThrow(
      "Carrier required"
    );
  });

  it("returns 5000 for an express carrier", () => {
    expect(getCarrierInsuranceCap(makeCarrier({ serviceLevel: "express" }))).toBe(5000);
  });

  it("returns 1000 for a standard carrier", () => {
    expect(getCarrierInsuranceCap(makeCarrier({ serviceLevel: "standard" }))).toBe(1000);
  });

  it("returns 50000 for a freight carrier", () => {
    expect(getCarrierInsuranceCap(makeCarrier({ serviceLevel: "freight" }))).toBe(50000);
  });

  it("returns the default 500 for an unrecognised service level", () => {
    const carrier = makeCarrier();
    (carrier as { serviceLevel: unknown }).serviceLevel = "overnight";
    expect(getCarrierInsuranceCap(carrier)).toBe(500);
  });
});
