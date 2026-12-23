import { describe, it, expect } from "vitest";
import {
  createGiftCard,
  redeemGiftCard,
  reloadGiftCard,
  validateGiftCardCode,
  GiftCard
} from "../src/gift-cards.js";
import type { Money } from "../src/types.js";

const usd = (amount: number): Money => ({ currency: "USD", amount });

describe("gift-cards", () => {
  describe("createGiftCard", () => {
    it("creates an active card with a trimmed, uppercased code", () => {
      const balance = usd(50);
      const card = createGiftCard("  abcd-1234  ", balance);
      expect(card.code).toBe("ABCD-1234");
      expect(card.active).toBe(true);
      expect(card.balance).toBe(balance);
    });

    it("accepts a code of exactly four characters after trimming", () => {
      expect(createGiftCard("  abcd ", usd(10)).code).toBe("ABCD");
    });

    it("throws when the code is empty", () => {
      expect(() => createGiftCard("", usd(10))).toThrow("Valid gift card code required");
    });

    it("throws when the code is whitespace only", () => {
      expect(() => createGiftCard("     ", usd(10))).toThrow("Valid gift card code required");
    });

    it("throws when the trimmed code is shorter than four characters", () => {
      expect(() => createGiftCard("  abc  ", usd(10))).toThrow("Valid gift card code required");
    });

    it("throws when the initial balance is zero", () => {
      expect(() => createGiftCard("ABCD", usd(0))).toThrow("Initial balance must be positive");
    });

    it("throws when the initial balance is negative", () => {
      expect(() => createGiftCard("ABCD", usd(-5))).toThrow("Initial balance must be positive");
    });

    it("checks the code before the balance", () => {
      expect(() => createGiftCard("", usd(0))).toThrow("Valid gift card code required");
    });
  });

  describe("redeemGiftCard", () => {
    const card = (amount: number, active = true): GiftCard => ({
      code: "ABCD",
      balance: usd(amount),
      active
    });

    it("applies the full charge when the balance covers it", () => {
      const original = card(50);
      const { card: updated, appliedAmount } = redeemGiftCard(original, usd(20));
      expect(appliedAmount).toEqual({ currency: "USD", amount: 20 });
      expect(updated.balance.amount).toBe(30);
      expect(updated.active).toBe(true);
      expect(updated.code).toBe("ABCD");
    });

    it("does not mutate the original card", () => {
      const original = card(50);
      redeemGiftCard(original, usd(20));
      expect(original.balance.amount).toBe(50);
      expect(original.active).toBe(true);
    });

    it("applies only the balance when the charge exceeds it and deactivates the card", () => {
      const { card: updated, appliedAmount } = redeemGiftCard(card(20), usd(50));
      expect(appliedAmount.amount).toBe(20);
      expect(updated.balance.amount).toBe(0);
      expect(updated.active).toBe(false);
    });

    it("deactivates the card when the charge equals the balance", () => {
      const { card: updated, appliedAmount } = redeemGiftCard(card(50), usd(50));
      expect(appliedAmount.amount).toBe(50);
      expect(updated.balance.amount).toBe(0);
      expect(updated.active).toBe(false);
    });

    it("applies nothing for a zero charge and keeps the card active", () => {
      const { card: updated, appliedAmount } = redeemGiftCard(card(50), usd(0));
      expect(appliedAmount.amount).toBe(0);
      expect(updated.balance.amount).toBe(50);
      expect(updated.active).toBe(true);
    });

    it("rounds the remaining balance to two decimal places", () => {
      const { card: updated } = redeemGiftCard(card(0.3), usd(0.1));
      expect(updated.balance.amount).toBe(0.2);
    });

    it("keeps the applied amount in the card currency", () => {
      const { appliedAmount } = redeemGiftCard(card(50), usd(10));
      expect(appliedAmount.currency).toBe("USD");
    });

    it("throws when the card is inactive", () => {
      expect(() => redeemGiftCard(card(50, false), usd(10))).toThrow("Gift card is inactive");
    });

    it("throws when the currencies differ", () => {
      const eur: Money = { currency: "EUR", amount: 10 };
      expect(() => redeemGiftCard(card(50), eur)).toThrow("Gift card currency mismatch");
    });

    it("reports an inactive card before a currency mismatch", () => {
      const eur: Money = { currency: "EUR", amount: 10 };
      expect(() => redeemGiftCard(card(50, false), eur)).toThrow("Gift card is inactive");
    });
  });

  describe("reloadGiftCard", () => {
    const card = (amount: number, active = true): GiftCard => ({
      code: "ABCD",
      balance: usd(amount),
      active
    });

    it("adds the reload amount to the balance", () => {
      const original = card(10);
      const updated = reloadGiftCard(original, usd(25));
      expect(updated.balance.amount).toBe(35);
      expect(updated.balance.currency).toBe("USD");
      expect(updated.code).toBe("ABCD");
      expect(updated.active).toBe(true);
    });

    it("does not mutate the original card", () => {
      const original = card(10);
      reloadGiftCard(original, usd(25));
      expect(original.balance.amount).toBe(10);
    });

    it("reactivates an inactive card", () => {
      const updated = reloadGiftCard(card(0, false), usd(20));
      expect(updated.active).toBe(true);
      expect(updated.balance.amount).toBe(20);
    });

    it("rounds the new balance to two decimal places", () => {
      const updated = reloadGiftCard(card(0.1), usd(0.2));
      expect(updated.balance.amount).toBe(0.3);
    });

    it("throws when the reload amount is zero", () => {
      expect(() => reloadGiftCard(card(10), usd(0))).toThrow("Reload amount must be positive");
    });

    it("throws when the reload amount is negative", () => {
      expect(() => reloadGiftCard(card(10), usd(-5))).toThrow("Reload amount must be positive");
    });

    it("throws when the currencies differ", () => {
      const eur: Money = { currency: "EUR", amount: 10 };
      expect(() => reloadGiftCard(card(10), eur)).toThrow("Currency mismatch for reload");
    });

    it("reports a non-positive amount before a currency mismatch", () => {
      const eur: Money = { currency: "EUR", amount: 0 };
      expect(() => reloadGiftCard(card(10), eur)).toThrow("Reload amount must be positive");
    });
  });

  describe("validateGiftCardCode", () => {
    it("accepts a code of four uppercase alphanumerics", () => {
      expect(validateGiftCardCode("ABCD")).toBe(true);
    });

    it("accepts a code with hyphens and digits", () => {
      expect(validateGiftCardCode("ABCD-1234")).toBe(true);
    });

    it("accepts a code of exactly twenty characters", () => {
      expect(validateGiftCardCode("A".repeat(20))).toBe(true);
    });

    it("trims surrounding whitespace before validating", () => {
      expect(validateGiftCardCode("  ABCD  ")).toBe(true);
    });

    it("rejects a code shorter than four characters", () => {
      expect(validateGiftCardCode("ABC")).toBe(false);
    });

    it("rejects a code longer than twenty characters", () => {
      expect(validateGiftCardCode("A".repeat(21))).toBe(false);
    });

    it("rejects lowercase letters", () => {
      expect(validateGiftCardCode("abcd")).toBe(false);
    });

    it("rejects characters outside the allowed set", () => {
      expect(validateGiftCardCode("AB_CD")).toBe(false);
      expect(validateGiftCardCode("AB CD")).toBe(false);
    });

    it("rejects an empty string", () => {
      expect(validateGiftCardCode("")).toBe(false);
    });

    it("rejects a whitespace-only string", () => {
      expect(validateGiftCardCode("    ")).toBe(false);
    });

    it("rejects a non-string value", () => {
      expect(validateGiftCardCode(1234 as unknown as string)).toBe(false);
    });
  });
});
