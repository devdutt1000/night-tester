import { describe, it, expect } from "vitest";
import {
  createWishlist,
  addProductToWishlist,
  removeProductFromWishlist,
  isProductInWishlist,
  Wishlist
} from "../src/wishlist.js";

describe("wishlist", () => {
  describe("createWishlist", () => {
    it("creates an empty wishlist with the given id and userId", () => {
      const wishlist = createWishlist("wl_1", "user_1");
      expect(wishlist).toEqual({ id: "wl_1", userId: "user_1", productIds: [] });
    });

    it("throws when id is empty", () => {
      expect(() => createWishlist("", "user_1")).toThrow(
        "ID and User ID are required for wishlist"
      );
    });

    it("throws when userId is empty", () => {
      expect(() => createWishlist("wl_1", "")).toThrow(
        "ID and User ID are required for wishlist"
      );
    });

    it("throws when both id and userId are empty", () => {
      expect(() => createWishlist("", "")).toThrow(
        "ID and User ID are required for wishlist"
      );
    });
  });

  describe("addProductToWishlist", () => {
    const base: Wishlist = createWishlist("wl_1", "user_1");

    it("appends a new product id", () => {
      const result = addProductToWishlist(base, "prod_1");
      expect(result.productIds).toEqual(["prod_1"]);
      expect(result.id).toBe("wl_1");
      expect(result.userId).toBe("user_1");
    });

    it("preserves insertion order when adding multiple products", () => {
      const once = addProductToWishlist(base, "prod_1");
      const twice = addProductToWishlist(once, "prod_2");
      expect(twice.productIds).toEqual(["prod_1", "prod_2"]);
    });

    it("returns the same wishlist when the product is already present", () => {
      const withOne = addProductToWishlist(base, "prod_1");
      const again = addProductToWishlist(withOne, "prod_1");
      expect(again).toBe(withOne);
      expect(again.productIds).toEqual(["prod_1"]);
    });

    it("does not mutate the original wishlist", () => {
      const original = addProductToWishlist(base, "prod_1");
      addProductToWishlist(original, "prod_2");
      expect(original.productIds).toEqual(["prod_1"]);
    });

    it("throws when productId is empty", () => {
      expect(() => addProductToWishlist(base, "")).toThrow("Product ID required");
    });
  });

  describe("removeProductFromWishlist", () => {
    const populated: Wishlist = {
      id: "wl_1",
      userId: "user_1",
      productIds: ["prod_1", "prod_2", "prod_3"]
    };

    it("removes the matching product id", () => {
      const result = removeProductFromWishlist(populated, "prod_2");
      expect(result.productIds).toEqual(["prod_1", "prod_3"]);
    });

    it("keeps id and userId unchanged", () => {
      const result = removeProductFromWishlist(populated, "prod_2");
      expect(result.id).toBe("wl_1");
      expect(result.userId).toBe("user_1");
    });

    it("leaves the list unchanged when the product is absent", () => {
      const result = removeProductFromWishlist(populated, "prod_missing");
      expect(result.productIds).toEqual(["prod_1", "prod_2", "prod_3"]);
    });

    it("returns an empty list when removing the only product", () => {
      const single = addProductToWishlist(createWishlist("wl_1", "user_1"), "prod_1");
      const result = removeProductFromWishlist(single, "prod_1");
      expect(result.productIds).toEqual([]);
    });

    it("does not mutate the original wishlist", () => {
      removeProductFromWishlist(populated, "prod_1");
      expect(populated.productIds).toEqual(["prod_1", "prod_2", "prod_3"]);
    });

    it("throws when productId is empty", () => {
      expect(() => removeProductFromWishlist(populated, "")).toThrow(
        "Product ID required"
      );
    });
  });

  describe("isProductInWishlist", () => {
    const wishlist: Wishlist = {
      id: "wl_1",
      userId: "user_1",
      productIds: ["prod_1", "prod_2"]
    };

    it("returns true when the product is in the wishlist", () => {
      expect(isProductInWishlist(wishlist, "prod_1")).toBe(true);
    });

    it("returns false when the product is not in the wishlist", () => {
      expect(isProductInWishlist(wishlist, "prod_9")).toBe(false);
    });

    it("returns false for an empty wishlist", () => {
      const empty = createWishlist("wl_1", "user_1");
      expect(isProductInWishlist(empty, "prod_1")).toBe(false);
    });

    it("returns false when the wishlist is null or undefined", () => {
      expect(isProductInWishlist(null as unknown as Wishlist, "prod_1")).toBe(false);
      expect(isProductInWishlist(undefined as unknown as Wishlist, "prod_1")).toBe(false);
    });

    it("returns false when productIds is missing", () => {
      const broken = { id: "wl_1", userId: "user_1" } as unknown as Wishlist;
      expect(isProductInWishlist(broken, "prod_1")).toBe(false);
    });
  });
});
