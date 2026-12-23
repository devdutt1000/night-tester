import { describe, it, expect } from "vitest";
import {
  evaluateFlashWindowGracePeriod,
  validateGracePeriodActive,
  calculateGracePeriodRemaining,
} from "../src/promotions-grace-period.js";
import type { PromotionResult } from "../src/promotions-types.js";

const END = "2026-12-01T12:00:00.000Z";
const MINUTE_MS = 60 * 1000;

function plusMs(iso: string, ms: number): string {
  return new Date(Date.parse(iso) + ms).toISOString();
}

function baseResult(overrides: Partial<PromotionResult> = {}): PromotionResult {
  return {
    promotionId: "flash-1",
    discountAmount: 15,
    freeShipping: true,
    freeItemIds: ["sku-1"],
    message: "Flash sale",
    ...overrides,
  };
}

const EXPIRED: PromotionResult = {
  promotionId: "flash-expired",
  discountAmount: 0,
  freeShipping: false,
  freeItemIds: [],
  message: "Flash sale and grace period have expired",
};

describe("evaluateFlashWindowGracePeriod", () => {
  describe("parameter validation", () => {
    it("throws when currentTimeString is empty", () => {
      expect(() =>
        evaluateFlashWindowGracePeriod("", END, 30, baseResult())
      ).toThrow("Invalid grace period parameters");
    });

    it("throws when flashEndTimeString is empty", () => {
      expect(() =>
        evaluateFlashWindowGracePeriod(END, "", 30, baseResult())
      ).toThrow("Invalid grace period parameters");
    });

    it("throws when gracePeriodMinutes is negative", () => {
      expect(() =>
        evaluateFlashWindowGracePeriod(END, END, -1, baseResult())
      ).toThrow("Invalid grace period parameters");
    });

    it("throws when baseResult is null", () => {
      expect(() =>
        evaluateFlashWindowGracePeriod(
          END,
          END,
          30,
          null as unknown as PromotionResult
        )
      ).toThrow("Invalid grace period parameters");
    });

    it("throws 'Invalid date format' when current time cannot be parsed", () => {
      expect(() =>
        evaluateFlashWindowGracePeriod("not-a-date", END, 30, baseResult())
      ).toThrow("Invalid date format");
    });

    it("throws 'Invalid date format' when end time cannot be parsed", () => {
      expect(() =>
        evaluateFlashWindowGracePeriod(END, "not-a-date", 30, baseResult())
      ).toThrow("Invalid date format");
    });
  });

  describe("before the flash window ends", () => {
    it("returns the base result unchanged (same reference)", () => {
      const base = baseResult();
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, -MINUTE_MS),
        END,
        30,
        base
      );
      expect(result).toBe(base);
    });
  });

  describe("exactly at the flash end time", () => {
    it("returns the base result unchanged (grace not applied at current === end)", () => {
      const base = baseResult();
      const result = evaluateFlashWindowGracePeriod(END, END, 30, base);
      expect(result).toBe(base);
      expect(result.message).toBe("Flash sale");
    });
  });

  describe("within the grace period", () => {
    it("returns a copy with the grace message appended", () => {
      const base = baseResult();
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, MINUTE_MS),
        END,
        30,
        base
      );
      expect(result).not.toBe(base);
      expect(result.message).toBe("Flash sale (Grace Period Applied)");
    });

    it("preserves all other fields of the base result", () => {
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, MINUTE_MS),
        END,
        30,
        baseResult()
      );
      expect(result.promotionId).toBe("flash-1");
      expect(result.discountAmount).toBe(15);
      expect(result.freeShipping).toBe(true);
      expect(result.freeItemIds).toEqual(["sku-1"]);
    });

    it("does not mutate the base result", () => {
      const base = baseResult();
      evaluateFlashWindowGracePeriod(plusMs(END, MINUTE_MS), END, 30, base);
      expect(base.message).toBe("Flash sale");
    });

    it("applies grace at 1 ms after end", () => {
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, 1),
        END,
        30,
        baseResult()
      );
      expect(result.message).toBe("Flash sale (Grace Period Applied)");
    });

    it("applies grace exactly at the grace boundary (end + grace)", () => {
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, 30 * MINUTE_MS),
        END,
        30,
        baseResult()
      );
      expect(result.message).toBe("Flash sale (Grace Period Applied)");
      expect(result.promotionId).toBe("flash-1");
    });
  });

  describe("after the grace period", () => {
    it("returns the expired result 1 ms past the grace boundary", () => {
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, 30 * MINUTE_MS + 1),
        END,
        30,
        baseResult()
      );
      expect(result).toEqual(EXPIRED);
    });

    it("returns the expired result well after the grace period", () => {
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, 24 * 60 * MINUTE_MS),
        END,
        30,
        baseResult()
      );
      expect(result).toEqual(EXPIRED);
    });

    it("returns expired result with zero discount and no free items", () => {
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, 5 * MINUTE_MS),
        END,
        0,
        baseResult()
      );
      expect(result.discountAmount).toBe(0);
      expect(result.freeShipping).toBe(false);
      expect(result.freeItemIds).toEqual([]);
    });
  });

  describe("zero grace period", () => {
    it("returns the base result at exactly the end time", () => {
      const base = baseResult();
      expect(evaluateFlashWindowGracePeriod(END, END, 0, base)).toBe(base);
    });

    it("returns the expired result 1 ms after the end time", () => {
      const result = evaluateFlashWindowGracePeriod(
        plusMs(END, 1),
        END,
        0,
        baseResult()
      );
      expect(result).toEqual(EXPIRED);
    });
  });
});

describe("validateGracePeriodActive", () => {
  it("throws 'Invalid date format' when current time cannot be parsed", () => {
    expect(() => validateGracePeriodActive("bogus", END, 30)).toThrow(
      "Invalid date format"
    );
  });

  it("throws 'Invalid date format' when end time cannot be parsed", () => {
    expect(() => validateGracePeriodActive(END, "bogus", 30)).toThrow(
      "Invalid date format"
    );
  });

  it("returns false before the end time", () => {
    expect(validateGracePeriodActive(plusMs(END, -1), END, 30)).toBe(false);
  });

  it("returns false exactly at the end time", () => {
    expect(validateGracePeriodActive(END, END, 30)).toBe(false);
  });

  it("returns true 1 ms after the end time", () => {
    expect(validateGracePeriodActive(plusMs(END, 1), END, 30)).toBe(true);
  });

  it("returns true exactly at the grace boundary", () => {
    expect(
      validateGracePeriodActive(plusMs(END, 30 * MINUTE_MS), END, 30)
    ).toBe(true);
  });

  it("returns false 1 ms past the grace boundary", () => {
    expect(
      validateGracePeriodActive(plusMs(END, 30 * MINUTE_MS + 1), END, 30)
    ).toBe(false);
  });

  it("returns false for any time after end when grace is zero", () => {
    expect(validateGracePeriodActive(plusMs(END, 1), END, 0)).toBe(false);
  });
});

describe("calculateGracePeriodRemaining", () => {
  it("throws 'Invalid date format' when current time cannot be parsed", () => {
    expect(() => calculateGracePeriodRemaining("bogus", END, 30)).toThrow(
      "Invalid date format"
    );
  });

  it("throws 'Invalid date format' when end time cannot be parsed", () => {
    expect(() => calculateGracePeriodRemaining(END, "bogus", 30)).toThrow(
      "Invalid date format"
    );
  });

  it("returns the full grace duration in ms at exactly the end time", () => {
    expect(calculateGracePeriodRemaining(END, END, 10)).toBe(10 * MINUTE_MS);
  });

  it("returns the time left until end + grace before the end time", () => {
    expect(
      calculateGracePeriodRemaining(plusMs(END, -MINUTE_MS), END, 10)
    ).toBe(11 * MINUTE_MS);
  });

  it("decreases as current time advances through the grace period", () => {
    const early = calculateGracePeriodRemaining(plusMs(END, MINUTE_MS), END, 10);
    const later = calculateGracePeriodRemaining(plusMs(END, 5 * MINUTE_MS), END, 10);
    expect(early).toBe(9 * MINUTE_MS);
    expect(later).toBe(5 * MINUTE_MS);
    expect(later).toBeLessThan(early);
  });

  it("returns 0 exactly at the grace boundary", () => {
    expect(
      calculateGracePeriodRemaining(plusMs(END, 10 * MINUTE_MS), END, 10)
    ).toBe(0);
  });

  it("clamps to 0 after the grace boundary", () => {
    expect(
      calculateGracePeriodRemaining(plusMs(END, 60 * MINUTE_MS), END, 10)
    ).toBe(0);
  });

  it("returns 0 when grace is zero and current time is after end", () => {
    expect(calculateGracePeriodRemaining(plusMs(END, 1), END, 0)).toBe(0);
  });
});
