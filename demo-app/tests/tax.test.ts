import { describe, it, expect } from "vitest";
import {
  calculateTax,
  isTaxExempt,
  computeItemTax,
  getTaxJurisdictionCode,
} from "../src/tax.js";
import type { Address, Money } from "../src/types.js";

const usAddress: Address = {
  street: "1 Main St",
  city: "Springfield",
  state: "IL",
  country: "US",
};

const ukAddress: Address = {
  street: "10 Downing St",
  city: "London",
  state: "LDN",
  country: "GB",
};

describe("tax", () => {
  describe("calculateTax", () => {
    it("applies the given rate for US addresses", () => {
      const subtotal: Money = { currency: "USD", amount: 1000 };
      expect(calculateTax(subtotal, 8, usAddress)).toEqual({
        currency: "USD",
        amount: 80,
      });
    });

    it("preserves the subtotal currency", () => {
      const subtotal: Money = { currency: "EUR", amount: 200 };
      expect(calculateTax(subtotal, 10, usAddress).currency).toBe("EUR");
    });

    it("treats the country code case-insensitively", () => {
      const subtotal: Money = { currency: "USD", amount: 1000 };
      const lower = { ...usAddress, country: "us" };
      expect(calculateTax(subtotal, 8, lower).amount).toBe(80);
    });

    it("uses the given rate for non-US addresses when it is at least 5%", () => {
      const subtotal: Money = { currency: "GBP", amount: 1000 };
      expect(calculateTax(subtotal, 20, ukAddress).amount).toBe(200);
    });

    it("raises the rate to a 5% minimum for non-US addresses", () => {
      const subtotal: Money = { currency: "GBP", amount: 1000 };
      expect(calculateTax(subtotal, 0, ukAddress).amount).toBe(50);
      expect(calculateTax(subtotal, 4.99, ukAddress).amount).toBe(50);
    });

    it("does not apply the 5% minimum to US addresses", () => {
      const subtotal: Money = { currency: "USD", amount: 1000 };
      expect(calculateTax(subtotal, 0, usAddress).amount).toBe(0);
      expect(calculateTax(subtotal, 4, usAddress).amount).toBe(40);
    });

    it("returns zero tax for a zero subtotal", () => {
      const subtotal: Money = { currency: "USD", amount: 0 };
      expect(calculateTax(subtotal, 10, usAddress).amount).toBe(0);
    });

    it("rounds the tax amount to two decimal places", () => {
      const subtotal: Money = { currency: "USD", amount: 100 };
      // 100 * 33.333 / 100 = 33.333 -> 33.33
      expect(calculateTax(subtotal, 33.333, usAddress).amount).toBe(33.33);
    });

    it("rounds half values up", () => {
      const subtotal: Money = { currency: "USD", amount: 1 };
      // 1 * 12.5 / 100 = 0.125 -> 0.13
      expect(calculateTax(subtotal, 12.5, usAddress).amount).toBe(0.13);
    });

    it("throws when the tax rate is negative", () => {
      const subtotal: Money = { currency: "USD", amount: 1000 };
      expect(() => calculateTax(subtotal, -1, usAddress)).toThrow(
        "Tax rate cannot be negative"
      );
    });

    it("throws when the address is missing", () => {
      const subtotal: Money = { currency: "USD", amount: 1000 };
      expect(() =>
        calculateTax(subtotal, 8, null as unknown as Address)
      ).toThrow("Valid address required for tax calculation");
    });

    it("throws when the address country is missing or empty", () => {
      const subtotal: Money = { currency: "USD", amount: 1000 };
      expect(() =>
        calculateTax(subtotal, 8, { ...usAddress, country: "" })
      ).toThrow("Valid address required for tax calculation");
      expect(() =>
        calculateTax(
          subtotal,
          8,
          { ...usAddress, country: undefined } as unknown as Address
        )
      ).toThrow("Valid address required for tax calculation");
    });
  });

  describe("isTaxExempt", () => {
    it("exempts admin users regardless of category", () => {
      expect(isTaxExempt("admin", "electronics")).toBe(true);
      expect(isTaxExempt("admin", "groceries")).toBe(true);
    });

    it("exempts groceries and medicines for non-admin users", () => {
      expect(isTaxExempt("customer", "groceries")).toBe(true);
      expect(isTaxExempt("customer", "medicines")).toBe(true);
      expect(isTaxExempt("guest", "medicines")).toBe(true);
    });

    it("does not exempt other categories for non-admin users", () => {
      expect(isTaxExempt("customer", "electronics")).toBe(false);
      expect(isTaxExempt("guest", "clothing")).toBe(false);
    });

    it("matches roles and categories case-sensitively", () => {
      expect(isTaxExempt("Admin", "electronics")).toBe(false);
      expect(isTaxExempt("customer", "Groceries")).toBe(false);
    });

    it("does not exempt an empty role or category", () => {
      expect(isTaxExempt("", "")).toBe(false);
    });
  });

  describe("computeItemTax", () => {
    it("computes tax on the line total (price times quantity)", () => {
      const price: Money = { currency: "USD", amount: 250 };
      // 250 * 3 = 750; 750 * 10 / 100 = 75
      expect(computeItemTax(price, 3, 10)).toEqual({
        currency: "USD",
        amount: 75,
      });
    });

    it("preserves the price currency", () => {
      const price: Money = { currency: "JPY", amount: 100 };
      expect(computeItemTax(price, 1, 10).currency).toBe("JPY");
    });

    it("returns zero tax for a zero rate", () => {
      const price: Money = { currency: "USD", amount: 250 };
      expect(computeItemTax(price, 2, 0).amount).toBe(0);
    });

    it("accepts fractional quantities", () => {
      const price: Money = { currency: "USD", amount: 100 };
      // 100 * 0.5 = 50; 50 * 10 / 100 = 5
      expect(computeItemTax(price, 0.5, 10).amount).toBe(5);
    });

    it("rounds the tax amount to two decimal places", () => {
      const price: Money = { currency: "USD", amount: 100 };
      // 100 * 1 * 33.333 / 100 = 33.333 -> 33.33
      expect(computeItemTax(price, 1, 33.333).amount).toBe(33.33);
    });

    it("rounds half values up", () => {
      const price: Money = { currency: "USD", amount: 1 };
      // 1 * 1 * 12.5 / 100 = 0.125 -> 0.13
      expect(computeItemTax(price, 1, 12.5).amount).toBe(0.13);
    });

    it("throws when quantity is zero", () => {
      const price: Money = { currency: "USD", amount: 100 };
      expect(() => computeItemTax(price, 0, 10)).toThrow(
        "Invalid quantity or tax rate"
      );
    });

    it("throws when quantity is negative", () => {
      const price: Money = { currency: "USD", amount: 100 };
      expect(() => computeItemTax(price, -1, 10)).toThrow(
        "Invalid quantity or tax rate"
      );
    });

    it("throws when the tax rate is negative", () => {
      const price: Money = { currency: "USD", amount: 100 };
      expect(() => computeItemTax(price, 1, -0.1)).toThrow(
        "Invalid quantity or tax rate"
      );
    });
  });

  describe("getTaxJurisdictionCode", () => {
    it("returns the uppercased COUNTRY-STATE code", () => {
      expect(getTaxJurisdictionCode(usAddress)).toBe("US-IL");
      expect(getTaxJurisdictionCode({ ...usAddress, country: "us", state: "ny" }))
        .toBe("US-NY");
    });

    it("uppercases mixed-case country and state codes", () => {
      expect(getTaxJurisdictionCode({ ...ukAddress, country: "Gb", state: "ldn" }))
        .toBe("GB-LDN");
    });

    it("throws when the address is missing", () => {
      expect(() =>
        getTaxJurisdictionCode(null as unknown as Address)
      ).toThrow("Incomplete address for jurisdiction");
    });

    it("throws when the state is missing or empty", () => {
      expect(() => getTaxJurisdictionCode({ ...usAddress, state: "" })).toThrow(
        "Incomplete address for jurisdiction"
      );
      expect(() =>
        getTaxJurisdictionCode({ ...usAddress, state: undefined } as unknown as Address)
      ).toThrow("Incomplete address for jurisdiction");
    });

    it("throws when the country is missing or empty", () => {
      expect(() => getTaxJurisdictionCode({ ...usAddress, country: "" })).toThrow(
        "Incomplete address for jurisdiction"
      );
      expect(() =>
        getTaxJurisdictionCode({ ...usAddress, country: undefined } as unknown as Address)
      ).toThrow("Incomplete address for jurisdiction");
    });
  });
});
