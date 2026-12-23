import { describe, it, expect } from "vitest";
import {
  evaluateBirthdayDiscount,
  validateBirthdateTag,
  calculateBirthdayDiscountValue
} from "../src/promotions-birthday.js";
import { CustomerProfile } from "../src/promotions-types.js";

describe("promotions-birthday", () => {
  const makeCustomer = (tags: string[]): CustomerProfile => ({
    customerId: "cust-1",
    tier: "gold",
    orderCount: 3,
    totalSpent: 420.5,
    tags
  });

  // Date-only ISO strings are parsed the same way on both sides, so local
  // timezone offsets shift today and the birthdate identically.
  const TODAY = "2026-12-23";

  describe("evaluateBirthdayDiscount", () => {
    describe("parameter validation", () => {
      it("throws when customer is missing", () => {
        expect(() =>
          evaluateBirthdayDiscount(undefined as unknown as CustomerProfile, TODAY, 10, 100)
        ).toThrow("Invalid birthday discount parameters");
      });

      it("throws when todayString is empty", () => {
        expect(() =>
          evaluateBirthdayDiscount(makeCustomer(["birthdate:1990-12-23"]), "", 10, 100)
        ).toThrow("Invalid birthday discount parameters");
      });

      it("throws when discountPercent is negative", () => {
        expect(() =>
          evaluateBirthdayDiscount(makeCustomer(["birthdate:1990-12-23"]), TODAY, -1, 100)
        ).toThrow("Invalid birthday discount parameters");
      });

      it("throws when subtotal is negative", () => {
        expect(() =>
          evaluateBirthdayDiscount(makeCustomer(["birthdate:1990-12-23"]), TODAY, 10, -0.01)
        ).toThrow("Invalid birthday discount parameters");
      });

      it("accepts zero discountPercent and zero subtotal without throwing", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["birthdate:1990-12-23"]),
          TODAY,
          0,
          0
        );
        expect(result.promotionId).toBe("birthday-discount-applied");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("birthdate tag lookup", () => {
      it("returns birthday-none when no birthdate tag exists", () => {
        const result = evaluateBirthdayDiscount(makeCustomer(["vip", "newsletter"]), TODAY, 10, 100);
        expect(result).toEqual({
          promotionId: "birthday-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "No birthdate recorded for customer"
        });
      });

      it("returns birthday-none when the tags list is empty", () => {
        const result = evaluateBirthdayDiscount(makeCustomer([]), TODAY, 10, 100);
        expect(result.promotionId).toBe("birthday-none");
        expect(result.message).toBe("No birthdate recorded for customer");
      });

      it("returns birthday-none when the birthdate tag has an empty value", () => {
        const result = evaluateBirthdayDiscount(makeCustomer(["birthdate:"]), TODAY, 10, 100);
        expect(result.promotionId).toBe("birthday-none");
        expect(result.message).toBe("No birthdate recorded for customer");
      });

      it("ignores tags that merely contain 'birthdate:' without the prefix", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["old-birthdate:1990-12-23"]),
          TODAY,
          10,
          100
        );
        expect(result.promotionId).toBe("birthday-none");
      });

      it("finds the birthdate tag among other tags", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["vip", "birthdate:1990-12-23", "newsletter"]),
          TODAY,
          10,
          200
        );
        expect(result.promotionId).toBe("birthday-discount-applied");
        expect(result.discountAmount).toBeCloseTo(20);
      });
    });

    describe("date validation", () => {
      it("throws 'Invalid date format' when todayString is not a date", () => {
        expect(() =>
          evaluateBirthdayDiscount(makeCustomer(["birthdate:1990-12-23"]), "not-a-date", 10, 100)
        ).toThrow("Invalid date format");
      });

      it("throws 'Invalid date format' when the birthdate tag is not a date", () => {
        expect(() =>
          evaluateBirthdayDiscount(makeCustomer(["birthdate:not-a-date"]), TODAY, 10, 100)
        ).toThrow("Invalid date format");
      });
    });

    describe("birthday matching", () => {
      it("applies the discount when today matches month and day", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["birthdate:1990-12-23"]),
          TODAY,
          10,
          250
        );
        expect(result).toEqual({
          promotionId: "birthday-discount-applied",
          discountAmount: 25,
          freeShipping: true,
          freeItemIds: [],
          message: "Birthday discount of 10% applied"
        });
      });

      it("ignores the birth year when matching", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["birthdate:1955-12-23"]),
          TODAY,
          5,
          100
        );
        expect(result.promotionId).toBe("birthday-discount-applied");
      });

      it("returns birthday-none when the month differs", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["birthdate:1990-11-23"]),
          TODAY,
          10,
          100
        );
        expect(result).toEqual({
          promotionId: "birthday-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Today is not the customer birthday"
        });
      });

      it("returns birthday-none when the day differs", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["birthdate:1990-12-22"]),
          TODAY,
          10,
          100
        );
        expect(result.promotionId).toBe("birthday-none");
        expect(result.message).toBe("Today is not the customer birthday");
      });

      it("returns zero discount on a birthday with zero percent", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["birthdate:1990-12-23"]),
          TODAY,
          0,
          100
        );
        expect(result.promotionId).toBe("birthday-discount-applied");
        expect(result.discountAmount).toBe(0);
        expect(result.freeShipping).toBe(true);
        expect(result.message).toBe("Birthday discount of 0% applied");
      });

      it("computes a fractional discount amount from subtotal and percent", () => {
        const result = evaluateBirthdayDiscount(
          makeCustomer(["birthdate:1990-12-23"]),
          TODAY,
          15,
          19.99
        );
        expect(result.discountAmount).toBeCloseTo(2.9985, 4);
      });
    });
  });

  describe("validateBirthdateTag", () => {
    it("returns false when the tag lacks the birthdate: prefix", () => {
      expect(validateBirthdateTag("1990-12-23")).toBe(false);
    });

    it("returns false when the prefix appears but not at the start", () => {
      expect(validateBirthdateTag("x-birthdate:1990-12-23")).toBe(false);
    });

    it("returns false when the value after the prefix is empty", () => {
      expect(validateBirthdateTag("birthdate:")).toBe(false);
    });

    it("returns false when the value after the prefix is not a date", () => {
      expect(validateBirthdateTag("birthdate:not-a-date")).toBe(false);
    });

    it("returns true for a valid birthdate tag", () => {
      expect(validateBirthdateTag("birthdate:1990-12-23")).toBe(true);
    });
  });

  describe("calculateBirthdayDiscountValue", () => {
    it("computes the percentage of the subtotal", () => {
      expect(calculateBirthdayDiscountValue(200, 10)).toBe(20);
    });

    it("returns zero when the subtotal is zero", () => {
      expect(calculateBirthdayDiscountValue(0, 25)).toBe(0);
    });

    it("returns zero when the percent is zero", () => {
      expect(calculateBirthdayDiscountValue(100, 0)).toBe(0);
    });

    it("handles fractional percentages", () => {
      expect(calculateBirthdayDiscountValue(80, 12.5)).toBe(10);
    });

    it("throws when subtotal is negative", () => {
      expect(() => calculateBirthdayDiscountValue(-1, 10)).toThrow("Invalid subtotal or percent");
    });

    it("throws when percent is negative", () => {
      expect(() => calculateBirthdayDiscountValue(100, -5)).toThrow("Invalid subtotal or percent");
    });
  });
});
