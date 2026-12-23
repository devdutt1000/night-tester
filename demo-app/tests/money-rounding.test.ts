import { describe, it, expect } from "vitest";
import {
  roundMoney,
  splitMoney,
  addMoney,
  subtractMoney
} from "../src/money-rounding.js";
import type { Money } from "../src/types.js";

const usd = (amount: number): Money => ({ currency: "USD", amount });

describe("money-rounding", () => {
  describe("roundMoney", () => {
    it("rounds to two decimals with the 'round' strategy", () => {
      expect(roundMoney(usd(1.231), "round").amount).toBe(1.23);
      expect(roundMoney(usd(1.236), "round").amount).toBe(1.24);
    });

    it("rounds negative amounts to the nearest cent with 'round'", () => {
      expect(roundMoney(usd(-1.236), "round").amount).toBe(-1.24);
    });

    it("truncates toward negative infinity with the 'floor' strategy", () => {
      expect(roundMoney(usd(1.239), "floor").amount).toBe(1.23);
      expect(roundMoney(usd(-1.231), "floor").amount).toBe(-1.24);
    });

    it("rounds toward positive infinity with the 'ceil' strategy", () => {
      expect(roundMoney(usd(1.231), "ceil").amount).toBe(1.24);
      expect(roundMoney(usd(-1.239), "ceil").amount).toBe(-1.23);
    });

    it("leaves amounts already at two decimals unchanged for every strategy", () => {
      expect(roundMoney(usd(5), "round").amount).toBe(5);
      expect(roundMoney(usd(5), "floor").amount).toBe(5);
      expect(roundMoney(usd(5), "ceil").amount).toBe(5);
    });

    it("handles zero", () => {
      expect(roundMoney(usd(0), "round").amount).toBe(0);
      expect(roundMoney(usd(0), "floor").amount).toBe(0);
      expect(roundMoney(usd(0), "ceil").amount).toBe(0);
    });

    it("handles large amounts", () => {
      expect(roundMoney(usd(1234567.891), "round").amount).toBe(1234567.89);
    });

    it("preserves the currency and returns a new object", () => {
      const input = usd(2.5);
      const result = roundMoney(input, "round");
      expect(result.currency).toBe("USD");
      expect(result).toEqual({ currency: "USD", amount: 2.5 });
      expect(result).not.toBe(input);
    });

    it("throws for a null or undefined money object", () => {
      // @ts-ignore
      expect(() => roundMoney(null, "round")).toThrowError("Invalid money object");
      // @ts-ignore
      expect(() => roundMoney(undefined, "round")).toThrowError("Invalid money object");
    });

    it("throws when amount is not a number", () => {
      // @ts-ignore
      expect(() => roundMoney({ currency: "USD", amount: "10" }, "round")).toThrowError(
        "Invalid money object"
      );
      // @ts-ignore
      expect(() => roundMoney({ currency: "USD" }, "floor")).toThrowError(
        "Invalid money object"
      );
    });

    it("throws for an unknown rounding strategy", () => {
      // @ts-ignore
      expect(() => roundMoney(usd(1), "bogus")).toThrowError(
        "Unknown rounding strategy: bogus"
      );
    });
  });

  describe("splitMoney", () => {
    it("splits an amount that does not divide evenly, putting the remainder in the last part", () => {
      const parts = splitMoney(usd(10), 3);
      expect(parts).toEqual([
        { currency: "USD", amount: 3.33 },
        { currency: "USD", amount: 3.33 },
        { currency: "USD", amount: 3.34 }
      ]);
    });

    it("splits an amount that divides evenly into equal parts", () => {
      expect(splitMoney(usd(9), 3)).toEqual([
        { currency: "USD", amount: 3 },
        { currency: "USD", amount: 3 },
        { currency: "USD", amount: 3 }
      ]);
    });

    it("returns the whole amount as a single part when parts is 1", () => {
      expect(splitMoney(usd(10), 1)).toEqual([{ currency: "USD", amount: 10 }]);
    });

    it("returns the requested number of parts", () => {
      const parts = splitMoney(usd(1), 4);
      expect(parts).toHaveLength(4);
      expect(parts.every((p) => p.amount === 0.25)).toBe(true);
    });

    it("keeps the currency on every part", () => {
      const parts = splitMoney({ currency: "EUR", amount: 7 }, 2);
      expect(parts.every((p) => p.currency === "EUR")).toBe(true);
    });

    it("throws when parts is zero", () => {
      expect(() => splitMoney(usd(10), 0)).toThrowError(
        "Parts must be a positive integer"
      );
    });

    it("throws when parts is negative", () => {
      expect(() => splitMoney(usd(10), -2)).toThrowError(
        "Parts must be a positive integer"
      );
    });

    it("throws when parts is not an integer", () => {
      expect(() => splitMoney(usd(10), 1.5)).toThrowError(
        "Parts must be a positive integer"
      );
    });

    it("throws when parts is NaN", () => {
      expect(() => splitMoney(usd(10), NaN)).toThrowError(
        "Parts must be a positive integer"
      );
    });
  });

  describe("addMoney", () => {
    it("adds two amounts in the same currency", () => {
      expect(addMoney(usd(1.1), usd(2.2))).toEqual({ currency: "USD", amount: 3.3 });
    });

    it("rounds floating-point noise to two decimals", () => {
      expect(addMoney(usd(0.1), usd(0.2)).amount).toBe(0.3);
    });

    it("adds negative amounts", () => {
      expect(addMoney(usd(-1.5), usd(0.25)).amount).toBe(-1.25);
    });

    it("throws when currencies differ", () => {
      expect(() =>
        addMoney(usd(1), { currency: "EUR", amount: 1 })
      ).toThrowError("Cannot add money with different currencies");
    });
  });

  describe("subtractMoney", () => {
    it("subtracts two amounts in the same currency", () => {
      expect(subtractMoney(usd(5), usd(1.25))).toEqual({ currency: "USD", amount: 3.75 });
    });

    it("rounds floating-point noise to two decimals", () => {
      expect(subtractMoney(usd(1), usd(0.7)).amount).toBe(0.3);
    });

    it("returns zero when subtracting an equal amount", () => {
      expect(subtractMoney(usd(5), usd(5)).amount).toBe(0);
    });

    it("throws when currencies differ", () => {
      expect(() =>
        subtractMoney(usd(5), { currency: "GBP", amount: 1 })
      ).toThrowError("Cannot subtract money with different currencies");
    });

    it("throws when the result would be negative", () => {
      expect(() => subtractMoney(usd(1), usd(2))).toThrowError(
        "Resulting money amount cannot be negative"
      );
    });
  });
});
