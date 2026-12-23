import { describe, it, expect } from "vitest";
import {
  evaluateFlashInventoryCap,
  validateFlashInventoryAvailable,
  calculateRemainingInventoryPercentage,
} from "../src/promotions-flash-inventory.js";
import type { PromotionResult } from "../src/promotions-types.js";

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

describe("evaluateFlashInventoryCap", () => {
  it("throws when results is null or undefined", () => {
    expect(() =>
      evaluateFlashInventoryCap(null as unknown as PromotionResult[], 5)
    ).toThrow("Invalid flash inventory parameters");
    expect(() =>
      evaluateFlashInventoryCap(undefined as unknown as PromotionResult[], 5)
    ).toThrow("Invalid flash inventory parameters");
  });

  it("throws when remaining inventory is negative", () => {
    expect(() => evaluateFlashInventoryCap([makeResult()], -1)).toThrow(
      "Invalid flash inventory parameters"
    );
  });

  it("returns the same results array when inventory is positive", () => {
    const results = [makeResult()];
    const out = evaluateFlashInventoryCap(results, 1);
    expect(out).toBe(results);
    expect(out[0].discountAmount).toBe(20);
  });

  it("returns the same array for an empty result list with positive inventory", () => {
    const results: PromotionResult[] = [];
    expect(evaluateFlashInventoryCap(results, 3)).toBe(results);
  });

  it("zeroes discount and free items when inventory is depleted", () => {
    const out = evaluateFlashInventoryCap(
      [makeResult({ discountAmount: 15, freeItemIds: ["sku-1", "sku-2"] })],
      0
    );
    expect(out).toHaveLength(1);
    expect(out[0].discountAmount).toBe(0);
    expect(out[0].freeItemIds).toEqual([]);
  });

  it("appends the sold-out note to the message when depleted", () => {
    const out = evaluateFlashInventoryCap(
      [makeResult({ message: "20% off" })],
      0
    );
    expect(out[0].message).toBe("20% off (Sold Out - Inventory Depleted)");
  });

  it("preserves promotionId and freeShipping when depleted", () => {
    const out = evaluateFlashInventoryCap(
      [makeResult({ promotionId: "promo-9", freeShipping: true })],
      0
    );
    expect(out[0].promotionId).toBe("promo-9");
    expect(out[0].freeShipping).toBe(true);
  });

  it("does not mutate the input results when depleted", () => {
    const input = makeResult({ discountAmount: 30, freeItemIds: ["sku-1"], message: "Deal" });
    const original = { ...input, freeItemIds: [...input.freeItemIds] };
    const out = evaluateFlashInventoryCap([input], 0);
    expect(out[0]).not.toBe(input);
    expect(input).toEqual(original);
  });

  it("returns an empty array when depleted and results are empty", () => {
    expect(evaluateFlashInventoryCap([], 0)).toEqual([]);
  });

  it("caps every result in the list when depleted", () => {
    const out = evaluateFlashInventoryCap(
      [
        makeResult({ promotionId: "a", discountAmount: 5 }),
        makeResult({ promotionId: "b", discountAmount: 10, freeItemIds: ["x"] }),
      ],
      0
    );
    expect(out.map((r) => r.promotionId)).toEqual(["a", "b"]);
    expect(out.map((r) => r.discountAmount)).toEqual([0, 0]);
    expect(out.every((r) => r.freeItemIds.length === 0)).toBe(true);
    expect(out.every((r) => r.message.endsWith("(Sold Out - Inventory Depleted)"))).toBe(true);
  });
});

describe("validateFlashInventoryAvailable", () => {
  it("throws when inventory is negative", () => {
    expect(() => validateFlashInventoryAvailable(-1)).toThrow(
      "Inventory cannot be negative"
    );
  });

  it("throws for a small negative fraction", () => {
    expect(() => validateFlashInventoryAvailable(-0.5)).toThrow(
      "Inventory cannot be negative"
    );
  });

  it("returns false when inventory is exactly zero", () => {
    expect(validateFlashInventoryAvailable(0)).toBe(false);
  });

  it("returns true when inventory is exactly one", () => {
    expect(validateFlashInventoryAvailable(1)).toBe(true);
  });

  it("returns true for a large inventory", () => {
    expect(validateFlashInventoryAvailable(10000)).toBe(true);
  });

  it("returns true for a positive fractional inventory", () => {
    expect(validateFlashInventoryAvailable(0.25)).toBe(true);
  });
});

describe("calculateRemainingInventoryPercentage", () => {
  it("throws when current stock is negative", () => {
    expect(() => calculateRemainingInventoryPercentage(-1, 10)).toThrow(
      "Invalid stock values"
    );
  });

  it("throws when initial stock is zero", () => {
    expect(() => calculateRemainingInventoryPercentage(0, 0)).toThrow(
      "Invalid stock values"
    );
  });

  it("throws when initial stock is negative", () => {
    expect(() => calculateRemainingInventoryPercentage(5, -10)).toThrow(
      "Invalid stock values"
    );
  });

  it("returns 0 when no stock remains", () => {
    expect(calculateRemainingInventoryPercentage(0, 10)).toBe(0);
  });

  it("returns 100 when all stock remains", () => {
    expect(calculateRemainingInventoryPercentage(10, 10)).toBe(100);
  });

  it("returns 50 for half the stock remaining", () => {
    expect(calculateRemainingInventoryPercentage(50, 100)).toBe(50);
  });

  it("returns a fractional percentage", () => {
    expect(calculateRemainingInventoryPercentage(1, 3)).toBeCloseTo(33.333, 3);
  });

  it("does not clamp when current stock exceeds initial stock", () => {
    expect(calculateRemainingInventoryPercentage(15, 10)).toBe(150);
  });
});
