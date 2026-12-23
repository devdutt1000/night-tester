import { describe, it, expect } from "vitest";
import { validateAddress, formatAddressString, isDomesticAddress } from "../src/address-validation.js";
import { Address } from "../src/types.js";

describe("address-validation", () => {
  describe("validateAddress", () => {
    it("returns invalid when address is null or undefined", () => {
      // @ts-ignore
      const resNull = validateAddress(null);
      expect(resNull.valid).toBe(false);
      expect(resNull.errors).toContain("Address object is null or undefined");

      // @ts-ignore
      const resUndefined = validateAddress(undefined);
      expect(resUndefined.valid).toBe(false);
      expect(resUndefined.errors).toContain("Address object is null or undefined");
    });

    it("validates a completely valid address", () => {
      const address: Address = {
        street: "123 Main St",
        city: "Seattle",
        state: "WA",
        zipCode: "98101",
        country: "USA"
      };
      const res = validateAddress(address);
      expect(res.valid).toBe(true);
      expect(res.errors).toEqual([]);
    });

    it("reports errors when required fields are missing, empty, or whitespace-only", () => {
      const address: Address = {
        street: "",
        city: "   ",
        state: "",
        zipCode: "",
        country: ""
      };
      const res = validateAddress(address);
      expect(res.valid).toBe(false);
      expect(res.errors).toContain("Street is required");
      expect(res.errors).toContain("City is required");
      expect(res.errors).toContain("State is required");
      expect(res.errors).toContain("Zip code is required");
      expect(res.errors).toContain("Country is required");
    });

    it("validates zip code format (valid formats and invalid formats)", () => {
      const validZipCodes = ["98101", "SW1A 1AA", "K1A-0B1", "1234567890", "ABC"];
      for (const zip of validZipCodes) {
        const address: Address = {
          street: "123 Main St",
          city: "Seattle",
          state: "WA",
          zipCode: zip,
          country: "USA"
        };
        const res = validateAddress(address);
        expect(res.valid).toBe(true);
      }

      const invalidZipCodes = ["12", "12345678901", "AB@C"];
      for (const zip of invalidZipCodes) {
        const address: Address = {
          street: "123 Main St",
          city: "Seattle",
          state: "WA",
          zipCode: zip,
          country: "USA"
        };
        const res = validateAddress(address);
        expect(res.valid).toBe(false);
        expect(res.errors).toContain("Invalid zip code format");
      }
    });
  });

  describe("formatAddressString", () => {
    it("formats a valid address correctly", () => {
      const address: Address = {
        street: "123 Main St",
        city: "Seattle",
        state: "WA",
        zipCode: "98101",
        country: "USA"
      };
      const formatted = formatAddressString(address);
      expect(formatted).toBe("123 Main St, Seattle, WA 98101, USA");
    });

    it("throws an error when formatting an invalid address", () => {
      const address: Address = {
        street: "",
        city: "Seattle",
        state: "WA",
        zipCode: "98101",
        country: "USA"
      };
      expect(() => formatAddressString(address)).toThrowError(
        /Cannot format invalid address: Street is required/
      );
    });
  });

  describe("isDomesticAddress", () => {
    it("returns true for matching country (case-insensitive and trimmed)", () => {
      const address: Address = {
        street: "123 Main St",
        city: "Seattle",
        state: "WA",
        zipCode: "98101",
        country: "  usa  "
      };
      expect(isDomesticAddress(address, "USA")).toBe(true);
      expect(isDomesticAddress(address, "  usa ")).toBe(true);
    });

    it("returns false for non-matching country", () => {
      const address: Address = {
        street: "123 Main St",
        city: "Vancouver",
        state: "BC",
        zipCode: "V6B 2W2",
        country: "Canada"
      };
      expect(isDomesticAddress(address, "USA")).toBe(false);
    });

    it("throws error when address or homeCountry is missing", () => {
      const address: Address = {
        street: "123 Main St",
        city: "Seattle",
        state: "WA",
        zipCode: "98101",
        country: "USA"
      };
      // @ts-ignore
      expect(() => isDomesticAddress(null, "USA")).toThrowError("Address and home country required");
      // @ts-ignore
      expect(() => isDomesticAddress(address, null)).toThrowError("Address and home country required");
      // @ts-ignore
      expect(() => isDomesticAddress(address, undefined)).toThrowError("Address and home country required");
    });
  });
});
