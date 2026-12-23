import { describe, it, expect } from "vitest";
import {
  calculateCartSubtotal,
  calculateItemUnitPrice,
  applyVolumePricing,
  convertCurrency
} from "../src/pricing.js";
import type { Cart, CartItem, Money } from "../src/types.js";

const money = (amount: number, currency = "USD"): Money => ({ currency, amount });

const makeItem = (price: Money, quantity: number): CartItem => ({
  product: {
    id: "p-1",
    sku: "SKU-1",
    name: "Product",
    description: "A product",
    price,
    category: "general",
    weightKg: 1
  },
  quantity
});

const makeCart = (items: ReadonlyArray<CartItem>): Cart => ({
  id: "cart-1",
  userId: "user-1",
  items
});

describe("pricing", () => {
  describe("calculateCartSubtotal", () => {
    it("throws 'Invalid cart' when the cart is null or undefined", () => {
      expect(() => calculateCartSubtotal(null as unknown as Cart)).toThrowError("Invalid cart");
      expect(() => calculateCartSubtotal(undefined as unknown as Cart)).toThrowError("Invalid cart");
    });

    it("throws 'Invalid cart' when the cart has no items array", () => {
      const cart = { id: "cart-1", userId: "user-1", items: undefined } as unknown as Cart;
      expect(() => calculateCartSubtotal(cart)).toThrowError("Invalid cart");
    });

    it("returns zero in USD for an empty cart", () => {
      expect(calculateCartSubtotal(makeCart([]))).toEqual({ currency: "USD", amount: 0 });
    });

    it("multiplies a single item's price by its quantity", () => {
      const cart = makeCart([makeItem(money(10), 3)]);
      expect(calculateCartSubtotal(cart)).toEqual({ currency: "USD", amount: 30 });
    });

    it("sums the line totals of multiple items", () => {
      const cart = makeCart([makeItem(money(10), 2), makeItem(money(5.5), 4)]);
      expect(calculateCartSubtotal(cart)).toEqual({ currency: "USD", amount: 42 });
    });

    it("rounds the total to two decimal places", () => {
      const cart = makeCart([makeItem(money(10.999), 1)]);
      expect(calculateCartSubtotal(cart)).toEqual({ currency: "USD", amount: 11 });
    });

    it("cleans up floating-point drift when summing items", () => {
      const cart = makeCart([makeItem(money(0.1), 3), makeItem(money(0.2), 1)]);
      expect(calculateCartSubtotal(cart).amount).toBe(0.5);
    });

    it("takes the currency from the last item in the cart", () => {
      const cart = makeCart([makeItem(money(10, "EUR"), 1), makeItem(money(10, "GBP"), 1)]);
      expect(calculateCartSubtotal(cart)).toEqual({ currency: "GBP", amount: 20 });
    });
  });

  describe("calculateItemUnitPrice", () => {
    it("throws when the tier multiplier is zero", () => {
      expect(() => calculateItemUnitPrice(money(10), 0)).toThrowError(
        "Tier multiplier must be positive"
      );
    });

    it("throws when the tier multiplier is negative", () => {
      expect(() => calculateItemUnitPrice(money(10), -1)).toThrowError(
        "Tier multiplier must be positive"
      );
    });

    it("multiplies the base amount by the tier multiplier", () => {
      expect(calculateItemUnitPrice(money(10), 1.5)).toEqual({ currency: "USD", amount: 15 });
    });

    it("returns the same amount when the multiplier is 1", () => {
      expect(calculateItemUnitPrice(money(42.5), 1)).toEqual({ currency: "USD", amount: 42.5 });
    });

    it("rounds the result to two decimal places", () => {
      expect(calculateItemUnitPrice(money(10), 1.333).amount).toBe(13.33);
      expect(calculateItemUnitPrice(money(10), 0.0561).amount).toBe(0.56);
    });

    it("preserves the base currency", () => {
      expect(calculateItemUnitPrice(money(10, "EUR"), 2).currency).toBe("EUR");
    });
  });

  describe("applyVolumePricing", () => {
    it("throws when quantity is zero", () => {
      expect(() => applyVolumePricing(money(100), 0)).toThrowError(
        "Quantity must be at least 1"
      );
    });

    it("throws when quantity is negative", () => {
      expect(() => applyVolumePricing(money(100), -5)).toThrowError(
        "Quantity must be at least 1"
      );
    });

    it("applies no discount for quantities below 10", () => {
      expect(applyVolumePricing(money(100), 1)).toEqual({ currency: "USD", amount: 100 });
      expect(applyVolumePricing(money(100), 9)).toEqual({ currency: "USD", amount: 100 });
    });

    it("applies a 10% discount from 10 up to 19 units", () => {
      expect(applyVolumePricing(money(100), 10).amount).toBe(90);
      expect(applyVolumePricing(money(100), 19).amount).toBe(90);
    });

    it("applies a 15% discount from 20 up to 49 units", () => {
      expect(applyVolumePricing(money(100), 20).amount).toBe(85);
      expect(applyVolumePricing(money(100), 49).amount).toBe(85);
    });

    it("applies a 20% discount from 50 units upward", () => {
      expect(applyVolumePricing(money(100), 50).amount).toBe(80);
      expect(applyVolumePricing(money(100), 1000).amount).toBe(80);
    });

    it("rounds the discounted amount to two decimal places", () => {
      expect(applyVolumePricing(money(9.99), 10)).toEqual({ currency: "USD", amount: 8.99 });
    });

    it("preserves the base currency", () => {
      expect(applyVolumePricing(money(100, "EUR"), 50).currency).toBe("EUR");
    });
  });

  describe("convertCurrency", () => {
    it("throws when the exchange rate is zero", () => {
      expect(() => convertCurrency(money(10), "EUR", 0)).toThrowError(
        "Exchange rate must be positive"
      );
    });

    it("throws when the exchange rate is negative", () => {
      expect(() => convertCurrency(money(10), "EUR", -0.5)).toThrowError(
        "Exchange rate must be positive"
      );
    });

    it("throws when the target currency is empty", () => {
      expect(() => convertCurrency(money(10), "", 1.2)).toThrowError(
        "Target currency required"
      );
    });

    it("reports the exchange-rate error first when both inputs are invalid", () => {
      expect(() => convertCurrency(money(10), "", 0)).toThrowError(
        "Exchange rate must be positive"
      );
    });

    it("multiplies the amount by the rate and sets the target currency", () => {
      expect(convertCurrency(money(10), "EUR", 0.9)).toEqual({ currency: "EUR", amount: 9 });
    });

    it("uppercases the target currency code", () => {
      expect(convertCurrency(money(10), "jpy", 150).currency).toBe("JPY");
    });

    it("rounds the converted amount to two decimal places", () => {
      expect(convertCurrency(money(10), "GBP", 0.7777).amount).toBe(7.78);
    });

    it("returns the same amount when the rate is 1", () => {
      expect(convertCurrency(money(25.5), "USD", 1)).toEqual({ currency: "USD", amount: 25.5 });
    });
  });
});
