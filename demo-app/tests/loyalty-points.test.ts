import { describe, it, expect } from "vitest";
import {
  createLoyaltyAccount,
  earnPoints,
  redeemPoints,
  calculatePointsValue,
  type LoyaltyAccount
} from "../src/loyalty-points.js";
import { type Money } from "../src/types.js";

describe("loyalty-points", () => {
  const usd = (amount: number): Money => ({ currency: "USD", amount });

  const accountWith = (points: number, tier: LoyaltyAccount["tier"] = "bronze"): LoyaltyAccount => ({
    userId: "user_1",
    points,
    tier
  });

  describe("createLoyaltyAccount", () => {
    it("creates a bronze account with zero points for a valid userId", () => {
      const account = createLoyaltyAccount("user_123");
      expect(account).toEqual({ userId: "user_123", points: 0, tier: "bronze" });
    });

    it("throws when userId is empty", () => {
      expect(() => createLoyaltyAccount("")).toThrow("User ID required");
    });
  });

  describe("earnPoints", () => {
    it("awards 10 points per currency unit spent", () => {
      const result = earnPoints(accountWith(0), usd(12));
      expect(result.points).toBe(120);
    });

    it("floors fractional points", () => {
      // 1.25 * 10 = 12.5 -> 12
      expect(earnPoints(accountWith(0), usd(1.25)).points).toBe(12);
    });

    it("awards zero points for a zero purchase", () => {
      const result = earnPoints(accountWith(50), usd(0));
      expect(result.points).toBe(50);
      expect(result.tier).toBe("bronze");
    });

    it("adds earned points to the existing balance", () => {
      const result = earnPoints(accountWith(300), usd(5));
      expect(result.points).toBe(350);
    });

    it("does not mutate the input account", () => {
      const account = accountWith(100, "bronze");
      const result = earnPoints(account, usd(10));
      expect(account).toEqual({ userId: "user_1", points: 100, tier: "bronze" });
      expect(result).not.toBe(account);
      expect(result.userId).toBe("user_1");
    });

    it("throws when the purchase amount is negative", () => {
      expect(() => earnPoints(accountWith(0), usd(-1))).toThrow(
        "Purchase amount cannot be negative"
      );
    });

    it("stays bronze below 2000 points", () => {
      expect(earnPoints(accountWith(0), usd(199)).tier).toBe("bronze");
    });

    it("reaches silver at exactly 2000 points", () => {
      const result = earnPoints(accountWith(0), usd(200));
      expect(result.points).toBe(2000);
      expect(result.tier).toBe("silver");
    });

    it("reaches gold at exactly 5000 points", () => {
      const result = earnPoints(accountWith(0), usd(500));
      expect(result.points).toBe(5000);
      expect(result.tier).toBe("gold");
    });

    it("reaches platinum at exactly 10000 points", () => {
      const result = earnPoints(accountWith(0), usd(1000));
      expect(result.points).toBe(10000);
      expect(result.tier).toBe("platinum");
    });

    it("stays silver just below the gold threshold", () => {
      const result = earnPoints(accountWith(0), usd(499.99));
      expect(result.points).toBe(4999);
      expect(result.tier).toBe("silver");
    });

    it("promotes an existing account when points cross a threshold", () => {
      const result = earnPoints(accountWith(1990, "bronze"), usd(1));
      expect(result.points).toBe(2000);
      expect(result.tier).toBe("silver");
    });

    it("keeps the current tier when points stay below every threshold", () => {
      const result = earnPoints(accountWith(0, "gold"), usd(1));
      expect(result.points).toBe(10);
      expect(result.tier).toBe("gold");
    });
  });

  describe("redeemPoints", () => {
    it("subtracts redeemed points from the balance", () => {
      const result = redeemPoints(accountWith(500), 200);
      expect(result.points).toBe(300);
    });

    it("allows redeeming the full balance", () => {
      const result = redeemPoints(accountWith(500), 500);
      expect(result.points).toBe(0);
    });

    it("keeps the tier unchanged after redemption", () => {
      const result = redeemPoints(accountWith(6000, "gold"), 1000);
      expect(result.points).toBe(5000);
      expect(result.tier).toBe("gold");
    });

    it("does not mutate the input account", () => {
      const account = accountWith(500);
      redeemPoints(account, 100);
      expect(account.points).toBe(500);
    });

    it("throws when redeeming zero points", () => {
      expect(() => redeemPoints(accountWith(100), 0)).toThrow(
        "Points to redeem must be positive"
      );
    });

    it("throws when redeeming a negative number of points", () => {
      expect(() => redeemPoints(accountWith(100), -5)).toThrow(
        "Points to redeem must be positive"
      );
    });

    it("throws when redeeming more points than the balance", () => {
      expect(() => redeemPoints(accountWith(100), 101)).toThrow(
        "Insufficient loyalty points"
      );
    });
  });

  describe("calculatePointsValue", () => {
    it("returns zero USD for zero points", () => {
      expect(calculatePointsValue(0)).toEqual({ currency: "USD", amount: 0 });
    });

    it("values 100 points at $1.00", () => {
      expect(calculatePointsValue(100)).toEqual({ currency: "USD", amount: 1 });
    });

    it("values 150 points at $1.50", () => {
      expect(calculatePointsValue(150)).toEqual({ currency: "USD", amount: 1.5 });
    });

    it("rounds to the nearest cent", () => {
      // 149 / 100 = 1.49 exactly after rounding to cents
      expect(calculatePointsValue(149).amount).toBe(1.49);
      expect(calculatePointsValue(1).amount).toBe(0.01);
    });

    it("always returns USD as the currency", () => {
      expect(calculatePointsValue(1234).currency).toBe("USD");
    });

    it("throws when points are negative", () => {
      expect(() => calculatePointsValue(-1)).toThrow("Points cannot be negative");
    });
  });
});
