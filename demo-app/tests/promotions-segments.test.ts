import { describe, it, expect } from "vitest";
import {
  evaluateCustomerSegmentDiscount,
  isVipCustomer,
  filterCustomersByMinimumSpend
} from "../src/promotions-segments.js";
import { CustomerProfile } from "../src/promotions-types.js";

describe("promotions-segments", () => {
  const makeCustomer = (overrides: Partial<CustomerProfile> = {}): CustomerProfile => ({
    customerId: "cust-1",
    tier: "gold",
    orderCount: 3,
    totalSpent: 420.5,
    tags: [],
    ...overrides
  });

  describe("evaluateCustomerSegmentDiscount", () => {
    describe("parameter validation", () => {
      it("throws when customer is missing", () => {
        expect(() =>
          evaluateCustomerSegmentDiscount(undefined as unknown as CustomerProfile, "gold", 10, 100)
        ).toThrow("Invalid customer segment parameters");
      });

      it("throws when targetTier is empty", () => {
        expect(() =>
          evaluateCustomerSegmentDiscount(makeCustomer(), "", 10, 100)
        ).toThrow("Invalid customer segment parameters");
      });

      it("throws when subtotal is negative", () => {
        expect(() =>
          evaluateCustomerSegmentDiscount(makeCustomer(), "gold", 10, -0.01)
        ).toThrow("Invalid customer segment parameters");
      });

      it("accepts a zero subtotal without throwing", () => {
        const result = evaluateCustomerSegmentDiscount(makeCustomer(), "gold", 10, 0);
        expect(result.promotionId).toBe("segment-gold");
        expect(result.discountAmount).toBe(0);
      });
    });

    describe("segment matching", () => {
      it("returns segment-none when neither tier nor tags match", () => {
        const result = evaluateCustomerSegmentDiscount(
          makeCustomer({ tier: "regular", tags: ["newsletter"] }),
          "vip",
          10,
          100
        );
        expect(result).toEqual({
          promotionId: "segment-none",
          discountAmount: 0,
          freeShipping: false,
          freeItemIds: [],
          message: "Customer does not match target segment"
        });
      });

      it("matches when the tier equals the target tier", () => {
        const result = evaluateCustomerSegmentDiscount(makeCustomer({ tier: "gold" }), "gold", 10, 200);
        expect(result.promotionId).toBe("segment-gold");
        expect(result.discountAmount).toBe(20);
        expect(result.freeShipping).toBe(false);
        expect(result.freeItemIds).toEqual([]);
        expect(result.message).toBe("Segment promotion for gold applied");
      });

      it("matches when the target tier appears in tags", () => {
        const result = evaluateCustomerSegmentDiscount(
          makeCustomer({ tier: "regular", tags: ["newsletter", "silver"] }),
          "silver",
          10,
          100
        );
        expect(result.promotionId).toBe("segment-silver");
        expect(result.discountAmount).toBe(10);
        expect(result.freeShipping).toBe(false);
      });

      it("does not match when the target tier is only a substring of a tag", () => {
        const result = evaluateCustomerSegmentDiscount(
          makeCustomer({ tier: "regular", tags: ["gold-member"] }),
          "gold",
          10,
          100
        );
        expect(result.promotionId).toBe("segment-none");
      });
    });

    describe("free shipping", () => {
      it("grants free shipping when the customer tier is vip", () => {
        const result = evaluateCustomerSegmentDiscount(makeCustomer({ tier: "vip" }), "vip", 10, 100);
        expect(result.promotionId).toBe("segment-vip");
        expect(result.freeShipping).toBe(true);
      });

      it("does not grant free shipping when vip is matched only via tags", () => {
        const result = evaluateCustomerSegmentDiscount(
          makeCustomer({ tier: "regular", tags: ["vip"] }),
          "vip",
          10,
          100
        );
        expect(result.promotionId).toBe("segment-vip");
        expect(result.freeShipping).toBe(false);
      });
    });

    describe("discount calculation", () => {
      it("returns zero discount amount for zero percent while still matching", () => {
        const result = evaluateCustomerSegmentDiscount(makeCustomer({ tier: "gold" }), "gold", 0, 100);
        expect(result.promotionId).toBe("segment-gold");
        expect(result.discountAmount).toBe(0);
      });

      it("computes a fractional discount from subtotal and percent", () => {
        const result = evaluateCustomerSegmentDiscount(makeCustomer({ tier: "gold" }), "gold", 15, 19.99);
        expect(result.discountAmount).toBeCloseTo(2.9985, 4);
      });

      it("returns zero discount amount for a non-matching customer regardless of percent", () => {
        const result = evaluateCustomerSegmentDiscount(
          makeCustomer({ tier: "regular", tags: [] }),
          "vip",
          50,
          1000
        );
        expect(result.discountAmount).toBe(0);
      });
    });
  });

  describe("isVipCustomer", () => {
    it("throws when customer is missing", () => {
      expect(() => isVipCustomer(undefined as unknown as CustomerProfile)).toThrow(
        "Customer profile required"
      );
    });

    it("returns true for a vip tier regardless of spend", () => {
      expect(isVipCustomer(makeCustomer({ tier: "vip", totalSpent: 0 }))).toBe(true);
    });

    it("returns true when totalSpent is above 10000", () => {
      expect(isVipCustomer(makeCustomer({ tier: "regular", totalSpent: 10000.01 }))).toBe(true);
    });

    it("returns false when totalSpent is exactly 10000", () => {
      expect(isVipCustomer(makeCustomer({ tier: "regular", totalSpent: 10000 }))).toBe(false);
    });

    it("returns false for a non-vip tier with low spend", () => {
      expect(isVipCustomer(makeCustomer({ tier: "silver", totalSpent: 500 }))).toBe(false);
    });

    it("ignores tags when checking vip status", () => {
      expect(isVipCustomer(makeCustomer({ tier: "regular", tags: ["vip"], totalSpent: 1 }))).toBe(false);
    });
  });

  describe("filterCustomersByMinimumSpend", () => {
    const customers: CustomerProfile[] = [
      makeCustomer({ customerId: "a", totalSpent: 50 }),
      makeCustomer({ customerId: "b", totalSpent: 100 }),
      makeCustomer({ customerId: "c", totalSpent: 250 })
    ];

    it("throws when the customer list is missing", () => {
      expect(() =>
        filterCustomersByMinimumSpend(undefined as unknown as CustomerProfile[], 10)
      ).toThrow("Invalid customer list or minSpend");
    });

    it("throws when minSpend is negative", () => {
      expect(() => filterCustomersByMinimumSpend(customers, -1)).toThrow(
        "Invalid customer list or minSpend"
      );
    });

    it("keeps customers whose spend is at or above the minimum", () => {
      const result = filterCustomersByMinimumSpend(customers, 100);
      expect(result.map(c => c.customerId)).toEqual(["b", "c"]);
    });

    it("returns every customer when minSpend is zero", () => {
      expect(filterCustomersByMinimumSpend(customers, 0)).toHaveLength(3);
    });

    it("returns an empty array when no customer meets the minimum", () => {
      expect(filterCustomersByMinimumSpend(customers, 1000)).toEqual([]);
    });

    it("returns an empty array for an empty input list", () => {
      expect(filterCustomersByMinimumSpend([], 0)).toEqual([]);
    });
  });
});
