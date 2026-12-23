import { describe, it, expect } from "vitest";
import {
  PromotionContext,
  CartItem,
  CustomerProfile,
  PromotionResult,
  PromotionRule
} from "../src/promotions-types.js";

describe("promotions-types", () => {
  it("allows creating a valid CartItem", () => {
    const item: CartItem = {
      productId: "prod_1",
      categoryId: "cat_shoes",
      quantity: 2,
      unitPrice: 4999,
      attributes: { color: "red", size: "M" }
    };
    expect(item.productId).toBe("prod_1");
    expect(item.categoryId).toBe("cat_shoes");
    expect(item.quantity).toBe(2);
    expect(item.unitPrice).toBe(4999);
    expect(item.attributes).toEqual({ color: "red", size: "M" });
  });

  it("allows an empty attributes record on CartItem", () => {
    const item: CartItem = {
      productId: "prod_2",
      categoryId: "cat_misc",
      quantity: 1,
      unitPrice: 0,
      attributes: {}
    };
    expect(Object.keys(item.attributes)).toHaveLength(0);
    expect(item.unitPrice).toBe(0);
  });

  it("allows creating a CustomerProfile for every tier", () => {
    const base: CustomerProfile = {
      customerId: "cust_1",
      tier: "regular",
      orderCount: 0,
      totalSpent: 0,
      tags: []
    };
    const tiers: CustomerProfile["tier"][] = ["regular", "silver", "gold", "vip"];
    tiers.forEach(tier => {
      const profile: CustomerProfile = { ...base, tier };
      expect(profile.tier).toBe(tier);
    });
    expect(base.tags).toEqual([]);
    expect(base.orderCount).toBe(0);
    expect(base.totalSpent).toBe(0);
  });

  it("allows a CustomerProfile with populated tags and history", () => {
    const profile: CustomerProfile = {
      customerId: "cust_2",
      tier: "vip",
      orderCount: 42,
      totalSpent: 987654,
      tags: ["newsletter", "beta"]
    };
    expect(profile.customerId).toBe("cust_2");
    expect(profile.orderCount).toBe(42);
    expect(profile.totalSpent).toBe(987654);
    expect(profile.tags).toEqual(["newsletter", "beta"]);
  });

  it("allows a PromotionContext with and without an optional couponCode", () => {
    const customer: CustomerProfile = {
      customerId: "cust_3",
      tier: "gold",
      orderCount: 5,
      totalSpent: 12000,
      tags: []
    };
    const item: CartItem = {
      productId: "prod_3",
      categoryId: "cat_books",
      quantity: 3,
      unitPrice: 1500,
      attributes: {}
    };

    const withCoupon: PromotionContext = {
      cartSubtotal: 4500,
      items: [item],
      customer,
      appliedPromotions: ["promo_a"],
      couponCode: "SAVE10",
      timestamp: "2026-12-23T10:00:00Z"
    };
    expect(withCoupon.couponCode).toBe("SAVE10");
    expect(withCoupon.items).toHaveLength(1);
    expect(withCoupon.items[0]).toBe(item);
    expect(withCoupon.customer.tier).toBe("gold");
    expect(withCoupon.appliedPromotions).toEqual(["promo_a"]);
    expect(withCoupon.cartSubtotal).toBe(4500);
    expect(withCoupon.timestamp).toBe("2026-12-23T10:00:00Z");

    const withoutCoupon: PromotionContext = {
      cartSubtotal: 0,
      items: [],
      customer,
      appliedPromotions: [],
      timestamp: "2026-12-23T10:00:00Z"
    };
    expect(withoutCoupon.couponCode).toBeUndefined();
    expect(withoutCoupon.items).toEqual([]);
    expect(withoutCoupon.appliedPromotions).toEqual([]);
  });

  it("allows creating a PromotionResult with and without free items", () => {
    const discounted: PromotionResult = {
      promotionId: "promo_a",
      discountAmount: 500,
      freeShipping: false,
      freeItemIds: [],
      message: "$5 off"
    };
    expect(discounted.promotionId).toBe("promo_a");
    expect(discounted.discountAmount).toBe(500);
    expect(discounted.freeShipping).toBe(false);
    expect(discounted.freeItemIds).toEqual([]);
    expect(discounted.message).toBe("$5 off");

    const gift: PromotionResult = {
      promotionId: "promo_gwp",
      discountAmount: 0,
      freeShipping: true,
      freeItemIds: ["prod_gift_1", "prod_gift_2"],
      message: "Free gift and shipping"
    };
    expect(gift.freeShipping).toBe(true);
    expect(gift.freeItemIds).toEqual(["prod_gift_1", "prod_gift_2"]);
    expect(gift.discountAmount).toBe(0);
  });

  it("allows creating a PromotionRule with exclusive and stackable settings", () => {
    const rule: PromotionRule = {
      id: "rule_1",
      name: "Summer Sale",
      priority: 10,
      isExclusive: true,
      stackableWithCategories: []
    };
    expect(rule.id).toBe("rule_1");
    expect(rule.name).toBe("Summer Sale");
    expect(rule.priority).toBe(10);
    expect(rule.isExclusive).toBe(true);
    expect(rule.stackableWithCategories).toEqual([]);

    const stackable: PromotionRule = {
      ...rule,
      id: "rule_2",
      isExclusive: false,
      stackableWithCategories: ["cat_shoes", "cat_books"]
    };
    expect(stackable.isExclusive).toBe(false);
    expect(stackable.stackableWithCategories).toEqual(["cat_shoes", "cat_books"]);
  });
});
