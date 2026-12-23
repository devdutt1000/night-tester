import { describe, it, expect } from "vitest";
import {
  createCart,
  addItemToCart,
  removeItemFromCart,
  updateCartItemQuantity,
  clearCart
} from "../src/cart.js";
import { Cart, Product } from "../src/types.js";

describe("cart", () => {
  const sampleProduct: Product = {
    id: "prod_1",
    sku: "SKU-001",
    name: "Test Product",
    description: "A product for testing",
    price: { currency: "USD", amount: 10.0 },
    category: "Test",
    weightKg: 0.5
  };

  const sampleProduct2: Product = {
    id: "prod_2",
    sku: "SKU-002",
    name: "Test Product 2",
    description: "Another product for testing",
    price: { currency: "USD", amount: 20.0 },
    category: "Test",
    weightKg: 1.0
  };

  describe("createCart", () => {
    it("creates a cart with valid userId", () => {
      const cart = createCart("user_123");
      expect(cart.userId).toBe("user_123");
      expect(cart.id).toMatch(/^cart_user_123_.+$/);
      expect(cart.items).toEqual([]);
    });

    it("throws an error when userId is empty, whitespace, or missing/falsy", () => {
      // @ts-ignore
      expect(() => createCart(null)).toThrowError("Invalid userId for cart creation");
      // @ts-ignore
      expect(() => createCart(undefined)).toThrowError("Invalid userId for cart creation");
      expect(() => createCart("")).toThrowError("Invalid userId for cart creation");
      expect(() => createCart("   ")).toThrowError("Invalid userId for cart creation");
    });
  });

  describe("addItemToCart", () => {
    it("adds a new item to an empty cart", () => {
      const cart = createCart("user_123");
      const updated = addItemToCart(cart, sampleProduct, 2);
      expect(updated.items).toHaveLength(1);
      expect(updated.items[0]).toEqual({ product: sampleProduct, quantity: 2 });
      // ensure immutability
      expect(cart.items).toHaveLength(0);
    });

    it("increments quantity when adding an existing product to the cart", () => {
      const cart = createCart("user_123");
      const cartWithItem = addItemToCart(cart, sampleProduct, 2);
      const updated = addItemToCart(cartWithItem, sampleProduct, 3);
      expect(updated.items).toHaveLength(1);
      expect(updated.items[0]).toEqual({ product: sampleProduct, quantity: 5 });
    });

    it("adds a second distinct product to the cart", () => {
      const cart = createCart("user_123");
      const cartWithItem = addItemToCart(cart, sampleProduct, 1);
      const updated = addItemToCart(cartWithItem, sampleProduct2, 4);
      expect(updated.items).toHaveLength(2);
      expect(updated.items[0]).toEqual({ product: sampleProduct, quantity: 1 });
      expect(updated.items[1]).toEqual({ product: sampleProduct2, quantity: 4 });
    });

    it("throws an error when quantity is zero or negative", () => {
      const cart = createCart("user_123");
      expect(() => addItemToCart(cart, sampleProduct, 0)).toThrowError("Quantity must be greater than zero");
      expect(() => addItemToCart(cart, sampleProduct, -1)).toThrowError("Quantity must be greater than zero");
    });

    it("throws an error when product is null, undefined, or missing id", () => {
      const cart = createCart("user_123");
      // @ts-ignore
      expect(() => addItemToCart(cart, null, 1)).toThrowError("Invalid product");
      // @ts-ignore
      expect(() => addItemToCart(cart, undefined, 1)).toThrowError("Invalid product");
      // @ts-ignore
      expect(() => addItemToCart(cart, { name: "No ID" }, 1)).toThrowError("Invalid product");
    });
  });

  describe("removeItemFromCart", () => {
    it("removes an existing item from the cart", () => {
      const cart = createCart("user_123");
      const cartWithItems = addItemToCart(
        addItemToCart(cart, sampleProduct, 1),
        sampleProduct2,
        2
      );
      const updated = removeItemFromCart(cartWithItems, sampleProduct.id);
      expect(updated.items).toHaveLength(1);
      expect(updated.items[0].product.id).toBe(sampleProduct2.id);
    });

    it("throws an error when productId is falsy/missing", () => {
      const cart = createCart("user_123");
      // @ts-ignore
      expect(() => removeItemFromCart(cart, null)).toThrowError("Product ID is required to remove item");
      // @ts-ignore
      expect(() => removeItemFromCart(cart, "")).toThrowError("Product ID is required to remove item");
    });

    it("throws an error when product is not found in the cart", () => {
      const cart = createCart("user_123");
      expect(() => removeItemFromCart(cart, "non_existent")).toThrowError("Product not found in cart");
    });
  });

  describe("updateCartItemQuantity", () => {
    it("updates quantity of an existing item", () => {
      const cart = createCart("user_123");
      const cartWithItem = addItemToCart(cart, sampleProduct, 2);
      const updated = updateCartItemQuantity(cartWithItem, sampleProduct.id, 10);
      expect(updated.items).toHaveLength(1);
      expect(updated.items[0].quantity).toBe(10);
    });

    it("removes item when quantity is set to zero", () => {
      const cart = createCart("user_123");
      const cartWithItem = addItemToCart(cart, sampleProduct, 2);
      const updated = updateCartItemQuantity(cartWithItem, sampleProduct.id, 0);
      expect(updated.items).toHaveLength(0);
    });

    it("throws an error when quantity is negative", () => {
      const cart = createCart("user_123");
      const cartWithItem = addItemToCart(cart, sampleProduct, 2);
      expect(() => updateCartItemQuantity(cartWithItem, sampleProduct.id, -2)).toThrowError("Quantity cannot be negative");
    });

    it("throws an error when product is not found in the cart", () => {
      const cart = createCart("user_123");
      expect(() => updateCartItemQuantity(cart, "non_existent", 5)).toThrowError("Product not found in cart");
    });
  });

  describe("clearCart", () => {
    it("clears all items from the cart", () => {
      const cart = createCart("user_123");
      const cartWithItems = addItemToCart(
        addItemToCart(cart, sampleProduct, 1),
        sampleProduct2,
        2
      );
      const cleared = clearCart(cartWithItems);
      expect(cleared.items).toEqual([]);
      expect(cleared.id).toBe(cartWithItems.id);
      expect(cleared.userId).toBe(cartWithItems.userId);
    });
  });
});
