import { describe, it, expect } from "vitest";
import {
  calculateShippingCost,
  estimateDeliveryDays,
  validateShippingWeight,
  getCarrierName
} from "../src/shipping.js";
import { Address } from "../src/types.js";

const usAddress: Address = {
  street: "123 Main St",
  city: "Seattle",
  state: "WA",
  zipCode: "98101",
  country: "US"
};

const intlAddress: Address = {
  street: "10 Downing St",
  city: "London",
  state: "LDN",
  postalCode: "SW1A 2AA",
  country: "GB"
};

describe("shipping", () => {
  describe("calculateShippingCost", () => {
    it("charges base 5.00 plus 2.50 per kg for US standard shipping", () => {
      expect(calculateShippingCost(2, usAddress, false)).toEqual({ currency: "USD", amount: 10 });
    });

    it("treats lowercase 'us' as domestic", () => {
      expect(calculateShippingCost(1, { ...usAddress, country: "us" }, false).amount).toBe(7.5);
    });

    it("charges base 15.00 for non-US addresses", () => {
      expect(calculateShippingCost(2, intlAddress, false)).toEqual({ currency: "USD", amount: 20 });
    });

    it("treats a country other than US (e.g. 'USA') as international", () => {
      expect(calculateShippingCost(0, { ...usAddress, country: "USA" }, false).amount).toBe(15);
    });

    it("multiplies the total by 1.8 for express shipping", () => {
      expect(calculateShippingCost(2, usAddress, true).amount).toBe(18);
      expect(calculateShippingCost(2, intlAddress, true).amount).toBe(36);
    });

    it("allows zero weight and charges only the base rate", () => {
      expect(calculateShippingCost(0, usAddress, false).amount).toBe(5);
      expect(calculateShippingCost(0, intlAddress, true).amount).toBe(27);
    });

    it("rounds the amount to two decimal places", () => {
      // 5 + 1.001 * 2.5 = 7.5025 -> 7.50
      expect(calculateShippingCost(1.001, usAddress, false).amount).toBe(7.5);
      // 5 + 1.003 * 2.5 = 7.5075 -> 7.51
      expect(calculateShippingCost(1.003, usAddress, false).amount).toBe(7.51);
    });

    it("always reports USD as the currency", () => {
      expect(calculateShippingCost(3, intlAddress, true).currency).toBe("USD");
    });

    it("throws when weight is negative", () => {
      expect(() => calculateShippingCost(-0.5, usAddress, false)).toThrow("Weight cannot be negative");
    });

    it("throws when the address is null or undefined", () => {
      // @ts-ignore
      expect(() => calculateShippingCost(1, null, false)).toThrow("Address required for shipping calculation");
      // @ts-ignore
      expect(() => calculateShippingCost(1, undefined, false)).toThrow("Address required for shipping calculation");
    });

    it("throws when the address country is missing or empty", () => {
      expect(() => calculateShippingCost(1, { ...usAddress, country: "" }, false)).toThrow(
        "Address required for shipping calculation"
      );
    });
  });

  describe("estimateDeliveryDays", () => {
    it("estimates 3 days for US standard delivery", () => {
      expect(estimateDeliveryDays(usAddress, false)).toBe(3);
    });

    it("estimates 7 days for non-US standard delivery", () => {
      expect(estimateDeliveryDays(intlAddress, false)).toBe(7);
    });

    it("halves the estimate for express delivery, rounding down", () => {
      expect(estimateDeliveryDays(usAddress, true)).toBe(1); // floor(3 / 2)
      expect(estimateDeliveryDays(intlAddress, true)).toBe(3); // floor(7 / 2)
    });

    it("treats lowercase 'us' as domestic", () => {
      expect(estimateDeliveryDays({ ...usAddress, country: "us" }, false)).toBe(3);
    });

    it("throws when the address is null or undefined", () => {
      // @ts-ignore
      expect(() => estimateDeliveryDays(null, false)).toThrow("Address required");
      // @ts-ignore
      expect(() => estimateDeliveryDays(undefined, true)).toThrow("Address required");
    });

    it("throws when the address country is missing or empty", () => {
      expect(() => estimateDeliveryDays({ ...usAddress, country: "" }, false)).toThrow("Address required");
    });
  });

  describe("validateShippingWeight", () => {
    it("accepts weights within the standard courier range", () => {
      expect(validateShippingWeight(0.001)).toBe(true);
      expect(validateShippingWeight(25)).toBe(true);
    });

    it("accepts exactly 50 kg as the upper boundary", () => {
      expect(validateShippingWeight(50)).toBe(true);
    });

    it("rejects weights above 50 kg as too heavy for standard courier", () => {
      expect(validateShippingWeight(50.001)).toBe(false);
      expect(validateShippingWeight(120)).toBe(false);
    });

    it("throws when weight is zero", () => {
      expect(() => validateShippingWeight(0)).toThrow("Weight must be positive");
    });

    it("throws when weight is negative", () => {
      expect(() => validateShippingWeight(-1)).toThrow("Weight must be positive");
    });
  });

  describe("getCarrierName", () => {
    it("selects AirExpress for express shipments under 10 kg", () => {
      expect(getCarrierName(0, true)).toBe("AirExpress");
      expect(getCarrierName(9.99, true)).toBe("AirExpress");
    });

    it("selects StandardGround for express shipments at or above 10 kg up to 30 kg", () => {
      expect(getCarrierName(10, true)).toBe("StandardGround");
      expect(getCarrierName(30, true)).toBe("StandardGround");
    });

    it("selects StandardGround for standard shipments up to 30 kg", () => {
      expect(getCarrierName(5, false)).toBe("StandardGround");
      expect(getCarrierName(30, false)).toBe("StandardGround");
    });

    it("selects FreightTransit for shipments over 30 kg, express or not", () => {
      expect(getCarrierName(30.01, false)).toBe("FreightTransit");
      expect(getCarrierName(31, true)).toBe("FreightTransit");
    });
  });
});
