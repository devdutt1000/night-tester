import { describe, it, expect } from "vitest";
import {
  evaluateFlashWindowExtension,
  validateExtensionWindow,
  calculateExtensionTimeRemaining,
} from "../src/promotions-flash-extension.js";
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

describe("evaluateFlashWindowExtension", () => {
  it("throws when baseResult is missing", () => {
    expect(() =>
      evaluateFlashWindowExtension(true, undefined as unknown as PromotionResult, 10)
    ).toThrow("Invalid flash extension parameters");
  });

  it("throws when baseResult is null", () => {
    expect(() =>
      evaluateFlashWindowExtension(false, null as unknown as PromotionResult, 10)
    ).toThrow("Invalid flash extension parameters");
  });

  it("throws when the bonus percent is negative", () => {
    expect(() => evaluateFlashWindowExtension(true, makeResult(), -1)).toThrow(
      "Invalid flash extension parameters"
    );
  });

  it("throws for a negative bonus even when the extension is inactive", () => {
    expect(() => evaluateFlashWindowExtension(false, makeResult(), -5)).toThrow(
      "Invalid flash extension parameters"
    );
  });

  it("returns the base result unchanged when the extension is inactive", () => {
    const base = makeResult();
    const out = evaluateFlashWindowExtension(false, base, 25);
    expect(out).toBe(base);
    expect(out.discountAmount).toBe(20);
    expect(out.message).toBe("Flash sale");
  });

  it("applies a percentage bonus to the discount when active", () => {
    const out = evaluateFlashWindowExtension(true, makeResult({ discountAmount: 200 }), 10);
    expect(out.discountAmount).toBe(220);
  });

  it("appends the bonus marker to the message when active", () => {
    const out = evaluateFlashWindowExtension(true, makeResult(), 10);
    expect(out.message).toBe("Flash sale (Flash Extension Bonus Applied)");
  });

  it("keeps the other result fields intact when active", () => {
    const base = makeResult({
      promotionId: "promo-42",
      freeShipping: true,
      freeItemIds: ["sku-1", "sku-2"],
    });
    const out = evaluateFlashWindowExtension(true, base, 50);
    expect(out.promotionId).toBe("promo-42");
    expect(out.freeShipping).toBe(true);
    expect(out.freeItemIds).toEqual(["sku-1", "sku-2"]);
  });

  it("does not mutate the input result", () => {
    const base = makeResult({ discountAmount: 40, message: "Base" });
    evaluateFlashWindowExtension(true, base, 50);
    expect(base.discountAmount).toBe(40);
    expect(base.message).toBe("Base");
  });

  it("returns a new object when active", () => {
    const base = makeResult();
    const out = evaluateFlashWindowExtension(true, base, 0);
    expect(out).not.toBe(base);
  });

  it("leaves the discount unchanged when the bonus is 0 and active", () => {
    const out = evaluateFlashWindowExtension(true, makeResult({ discountAmount: 20 }), 0);
    expect(out.discountAmount).toBe(20);
    expect(out.message).toBe("Flash sale (Flash Extension Bonus Applied)");
  });

  it("doubles the discount for a 100% bonus", () => {
    const out = evaluateFlashWindowExtension(true, makeResult({ discountAmount: 30 }), 100);
    expect(out.discountAmount).toBe(60);
  });

  it("handles fractional bonus percentages", () => {
    const out = evaluateFlashWindowExtension(true, makeResult({ discountAmount: 100 }), 12.5);
    expect(out.discountAmount).toBeCloseTo(112.5, 10);
  });

  it("handles a zero base discount", () => {
    const out = evaluateFlashWindowExtension(true, makeResult({ discountAmount: 0 }), 50);
    expect(out.discountAmount).toBe(0);
  });
});

describe("validateExtensionWindow", () => {
  it("returns true when current time is before the end time", () => {
    expect(
      validateExtensionWindow("2026-01-01T10:00:00Z", "2026-01-01T11:00:00Z")
    ).toBe(true);
  });

  it("returns true when current time equals the end time", () => {
    expect(
      validateExtensionWindow("2026-01-01T11:00:00Z", "2026-01-01T11:00:00Z")
    ).toBe(true);
  });

  it("returns false when current time is after the end time", () => {
    expect(
      validateExtensionWindow("2026-01-01T12:00:00Z", "2026-01-01T11:00:00Z")
    ).toBe(false);
  });

  it("throws when the current time string is invalid", () => {
    expect(() =>
      validateExtensionWindow("not-a-date", "2026-01-01T11:00:00Z")
    ).toThrow("Invalid date format");
  });

  it("throws when the end time string is invalid", () => {
    expect(() =>
      validateExtensionWindow("2026-01-01T10:00:00Z", "garbage")
    ).toThrow("Invalid date format");
  });

  it("throws when both strings are invalid", () => {
    expect(() => validateExtensionWindow("", "")).toThrow("Invalid date format");
  });
});

describe("calculateExtensionTimeRemaining", () => {
  it("returns the milliseconds remaining until the end time", () => {
    expect(
      calculateExtensionTimeRemaining("2026-01-01T10:00:00Z", "2026-01-01T10:00:05Z")
    ).toBe(5000);
  });

  it("returns 0 when current time equals the end time", () => {
    expect(
      calculateExtensionTimeRemaining("2026-01-01T10:00:00Z", "2026-01-01T10:00:00Z")
    ).toBe(0);
  });

  it("clamps to 0 when the window has already ended", () => {
    expect(
      calculateExtensionTimeRemaining("2026-01-01T12:00:00Z", "2026-01-01T10:00:00Z")
    ).toBe(0);
  });

  it("returns the remaining time across a day boundary", () => {
    expect(
      calculateExtensionTimeRemaining("2026-01-01T23:59:00Z", "2026-01-02T00:01:00Z")
    ).toBe(120000);
  });

  it("throws when the current time string is invalid", () => {
    expect(() =>
      calculateExtensionTimeRemaining("bad", "2026-01-01T10:00:00Z")
    ).toThrow("Invalid date format");
  });

  it("throws when the end time string is invalid", () => {
    expect(() =>
      calculateExtensionTimeRemaining("2026-01-01T10:00:00Z", "bad")
    ).toThrow("Invalid date format");
  });
});
