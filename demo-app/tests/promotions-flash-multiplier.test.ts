import { describe, it, expect } from "vitest";
import {
  evaluateFlashFlashSaleMultiplier,
  validateMultiplierValue,
  calculateMultipliedDiscount,
} from "../src/promotions-flash-multiplier.js";
import type { CartItem, PromotionResult } from "../src/promotions-types.js";

function makeResult(overrides: Partial<PromotionResult> = {}): PromotionResult {
  return {
    promotionId: "flash-1",
    discountAmount: 20,
    freeShipping: false,
    freeItemIds: [],
    message: "Flash sale",
    ...overrides,
  };
}

function makeItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId: "p-1",
    categoryId: "c-1",
    quantity: 1,
    unitPrice: 10,
    attributes: {},
    ...overrides,
  };
}

describe("evaluateFlashFlashSaleMultiplier", () => {
  it("throws when results is missing", () => {
    expect(() =>
      evaluateFlashFlashSaleMultiplier(undefined as unknown as PromotionResult[], [makeItem()], 2)
    ).toThrow("Invalid flash multiplier parameters");
  });

  it("throws when results is null", () => {
    expect(() =>
      evaluateFlashFlashSaleMultiplier(null as unknown as PromotionResult[], [makeItem()], 2)
    ).toThrow("Invalid flash multiplier parameters");
  });

  it("throws when items is missing", () => {
    expect(() =>
      evaluateFlashFlashSaleMultiplier([makeResult()], undefined as unknown as CartItem[], 2)
    ).toThrow("Invalid flash multiplier parameters");
  });

  it("throws when items is null", () => {
    expect(() =>
      evaluateFlashFlashSaleMultiplier([makeResult()], null as unknown as CartItem[], 2)
    ).toThrow("Invalid flash multiplier parameters");
  });

  it("throws when the multiplier is zero", () => {
    expect(() => evaluateFlashFlashSaleMultiplier([makeResult()], [makeItem()], 0)).toThrow(
      "Invalid flash multiplier parameters"
    );
  });

  it("throws when the multiplier is negative", () => {
    expect(() => evaluateFlashFlashSaleMultiplier([makeResult()], [makeItem()], -2)).toThrow(
      "Invalid flash multiplier parameters"
    );
  });

  it("returns an empty array when there are no results", () => {
    expect(evaluateFlashFlashSaleMultiplier([], [makeItem()], 2)).toEqual([]);
  });

  it("multiplies discountAmount by the multiplier", () => {
    const [out] = evaluateFlashFlashSaleMultiplier([makeResult({ discountAmount: 20 })], [makeItem()], 1.5);
    expect(out.discountAmount).toBe(30);
  });

  it("appends the multiplier to the message", () => {
    const [out] = evaluateFlashFlashSaleMultiplier([makeResult({ message: "Flash sale" })], [makeItem()], 2);
    expect(out.message).toBe("Flash sale (Flash Multiplier x2)");
  });

  it("keeps the original amount when the multiplier is 1", () => {
    const [out] = evaluateFlashFlashSaleMultiplier([makeResult({ discountAmount: 20 })], [makeItem()], 1);
    expect(out.discountAmount).toBe(20);
  });

  it("preserves the other fields of each result", () => {
    const input = makeResult({
      promotionId: "flash-9",
      freeShipping: true,
      freeItemIds: ["item-a"],
    });
    const [out] = evaluateFlashFlashSaleMultiplier([input], [makeItem()], 2);
    expect(out.promotionId).toBe("flash-9");
    expect(out.freeShipping).toBe(true);
    expect(out.freeItemIds).toEqual(["item-a"]);
  });

  it("maps every result, preserving order", () => {
    const out = evaluateFlashFlashSaleMultiplier(
      [
        makeResult({ promotionId: "a", discountAmount: 5 }),
        makeResult({ promotionId: "b", discountAmount: 7 }),
      ],
      [makeItem()],
      2
    );
    expect(out.map(r => r.promotionId)).toEqual(["a", "b"]);
    expect(out.map(r => r.discountAmount)).toEqual([10, 14]);
  });

  it("does not mutate the input results", () => {
    const input = [makeResult({ discountAmount: 20, message: "Flash sale" })];
    evaluateFlashFlashSaleMultiplier(input, [makeItem()], 3);
    expect(input[0].discountAmount).toBe(20);
    expect(input[0].message).toBe("Flash sale");
  });
});

describe("validateMultiplierValue", () => {
  it("throws when the multiplier is zero", () => {
    expect(() => validateMultiplierValue(0)).toThrow("Multiplier must be positive");
  });

  it("throws when the multiplier is negative", () => {
    expect(() => validateMultiplierValue(-1)).toThrow("Multiplier must be positive");
  });

  it("returns false for a multiplier below 1.0", () => {
    expect(validateMultiplierValue(0.5)).toBe(false);
  });

  it("returns true at the lower bound 1.0", () => {
    expect(validateMultiplierValue(1.0)).toBe(true);
  });

  it("returns true for a value inside the range", () => {
    expect(validateMultiplierValue(2.5)).toBe(true);
  });

  it("returns true at the upper bound 5.0", () => {
    expect(validateMultiplierValue(5.0)).toBe(true);
  });

  it("returns false for a multiplier above 5.0", () => {
    expect(validateMultiplierValue(5.01)).toBe(false);
  });
});

describe("calculateMultipliedDiscount", () => {
  it("throws when the discount is negative", () => {
    expect(() => calculateMultipliedDiscount(-1, 2)).toThrow("Invalid discount or multiplier");
  });

  it("throws when the multiplier is zero", () => {
    expect(() => calculateMultipliedDiscount(10, 0)).toThrow("Invalid discount or multiplier");
  });

  it("throws when the multiplier is negative", () => {
    expect(() => calculateMultipliedDiscount(10, -2)).toThrow("Invalid discount or multiplier");
  });

  it("returns the product of discount and multiplier", () => {
    expect(calculateMultipliedDiscount(10, 2.5)).toBe(25);
  });

  it("returns zero for a zero discount", () => {
    expect(calculateMultipliedDiscount(0, 3)).toBe(0);
  });

  it("returns the discount unchanged when the multiplier is 1", () => {
    expect(calculateMultipliedDiscount(42, 1)).toBe(42);
  });
});
