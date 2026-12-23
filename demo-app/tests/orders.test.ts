import { describe, it, expect } from "vitest";
import {
  createOrder,
  validateOrderTotals,
  getOrderSummaryLine
} from "../src/orders.js";
import { Cart, CartItem, Address, Money, Order, OrderLineItem, Product } from "../src/types.js";

describe("orders", () => {
  const address: Address = {
    street: "1 Main St",
    city: "Springfield",
    state: "IL",
    postalCode: "62701",
    country: "US"
  };

  const product: Product = {
    id: "prod_1",
    sku: "SKU-001",
    name: "Test Product",
    description: "A product for testing",
    price: { currency: "USD", amount: 10.0 },
    category: "Test",
    weightKg: 0.5
  };

  const product2: Product = {
    id: "prod_2",
    sku: "SKU-002",
    name: "Test Product 2",
    description: "Another product for testing",
    price: { currency: "USD", amount: 20.0 },
    category: "Test",
    weightKg: 1.0
  };

  const cartOf = (items: ReadonlyArray<CartItem>): Cart => ({
    id: "cart_1",
    userId: "user_1",
    items
  });

  const money = (amount: number, currency = "USD"): Money => ({ currency, amount });

  describe("createOrder", () => {
    const singleItemCart = cartOf([{ product, quantity: 2 }]);

    it("builds an order with the supplied identifiers and address", () => {
      const order = createOrder(
        "order_1",
        "user_1",
        singleItemCart,
        money(20),
        money(0),
        money(0),
        money(0),
        address
      );

      expect(order.id).toBe("order_1");
      expect(order.userId).toBe("user_1");
      expect(order.shippingAddress).toBe(address);
    });

    it("starts every order as pending with a static createdAt", () => {
      const order = createOrder(
        "order_1",
        "user_1",
        singleItemCart,
        money(20),
        money(0),
        money(0),
        money(0),
        address
      );

      expect(order.status).toBe("pending");
      expect(order.createdAt).toBe("2025-01-01T00:00:00Z");
    });

    it("passes subtotal, discount, tax and shipping through unchanged", () => {
      const subtotal = money(20);
      const discount = money(2);
      const tax = money(1.5);
      const shipping = money(5);

      const order = createOrder(
        "order_1",
        "user_1",
        singleItemCart,
        subtotal,
        discount,
        tax,
        shipping,
        address
      );

      expect(order.subtotal).toBe(subtotal);
      expect(order.discountTotal).toBe(discount);
      expect(order.taxTotal).toBe(tax);
      expect(order.shippingTotal).toBe(shipping);
    });

    it("computes grandTotal as subtotal - discount + tax + shipping in the subtotal currency", () => {
      const order = createOrder(
        "order_1",
        "user_1",
        singleItemCart,
        money(100),
        money(10),
        money(8.5),
        money(5),
        address
      );

      expect(order.grandTotal).toEqual({ currency: "USD", amount: 103.5 });
    });

    it("rounds grandTotal to two decimal places", () => {
      const down = createOrder(
        "order_1", "user_1", singleItemCart,
        money(10.004), money(0), money(0), money(0), address
      );
      const up = createOrder(
        "order_1", "user_1", singleItemCart,
        money(10.006), money(0), money(0), money(0), address
      );

      expect(down.grandTotal.amount).toBe(10);
      expect(up.grandTotal.amount).toBe(10.01);
    });

    it("maps each cart item to a line item with product details", () => {
      const cart = cartOf([{ product, quantity: 3 }]);
      const order = createOrder(
        "order_1", "user_1", cart,
        money(30), money(0), money(0), money(0), address
      );

      expect(order.items).toHaveLength(1);
      const line: OrderLineItem = order.items[0];
      expect(line.productId).toBe("prod_1");
      expect(line.sku).toBe("SKU-001");
      expect(line.name).toBe("Test Product");
      expect(line.unitPrice).toBe(product.price);
      expect(line.quantity).toBe(3);
      expect(line.total).toEqual({ currency: "USD", amount: 30 });
    });

    it("preserves cart item order across multiple line items", () => {
      const cart = cartOf([
        { product, quantity: 1 },
        { product: product2, quantity: 2 }
      ]);
      const order = createOrder(
        "order_1", "user_1", cart,
        money(50), money(0), money(0), money(0), address
      );

      expect(order.items.map(i => i.productId)).toEqual(["prod_1", "prod_2"]);
      expect(order.items[1].total).toEqual({ currency: "USD", amount: 40 });
    });

    it("rounds each line total to two decimal places", () => {
      const cheap: Product = { ...product, id: "prod_cheap", price: { currency: "USD", amount: 0.1 } };
      const cart = cartOf([{ product: cheap, quantity: 3 }]);
      const order = createOrder(
        "order_1", "user_1", cart,
        money(0.3), money(0), money(0), money(0), address
      );

      expect(order.items[0].total.amount).toBe(0.3);
    });

    it("takes the line total currency from the product price", () => {
      const euro: Product = { ...product, price: { currency: "EUR", amount: 5 } };
      const cart = cartOf([{ product: euro, quantity: 2 }]);
      const order = createOrder(
        "order_1", "user_1", cart,
        money(10), money(0), money(0), money(0), address
      );

      expect(order.items[0].total).toEqual({ currency: "EUR", amount: 10 });
    });

    it("throws when the order id is missing", () => {
      expect(() =>
        createOrder("", "user_1", singleItemCart, money(20), money(0), money(0), money(0), address)
      ).toThrow("Order ID and User ID are required");
    });

    it("throws when the user id is missing", () => {
      expect(() =>
        createOrder("order_1", "", singleItemCart, money(20), money(0), money(0), money(0), address)
      ).toThrow("Order ID and User ID are required");
    });

    it("throws when the cart has no items", () => {
      expect(() =>
        createOrder("order_1", "user_1", cartOf([]), money(0), money(0), money(0), money(0), address)
      ).toThrow("Cannot create order from empty cart");
    });

    it("throws when the cart items are undefined", () => {
      const broken = { id: "cart_1", userId: "user_1", items: undefined } as unknown as Cart;
      expect(() =>
        createOrder("order_1", "user_1", broken, money(0), money(0), money(0), money(0), address)
      ).toThrow("Cannot create order from empty cart");
    });
  });

  describe("validateOrderTotals", () => {
    const makeLine = (total: number): OrderLineItem => ({
      productId: "prod_1",
      sku: "SKU-001",
      name: "Test Product",
      unitPrice: money(total),
      quantity: 1,
      total: money(total)
    });

    const makeOrder = (overrides: Partial<Order> = {}): Order => ({
      id: "order_1",
      userId: "user_1",
      items: [makeLine(10), makeLine(20)],
      subtotal: money(30),
      discountTotal: money(3),
      taxTotal: money(2),
      shippingTotal: money(5),
      grandTotal: money(34),
      status: "pending",
      createdAt: "2025-01-01T00:00:00Z",
      shippingAddress: address,
      ...overrides
    });

    it("returns true when totals are consistent", () => {
      expect(validateOrderTotals(makeOrder())).toBe(true);
    });

    it("returns true for an order with no items and zero totals", () => {
      const order = makeOrder({
        items: [],
        subtotal: money(0),
        discountTotal: money(0),
        taxTotal: money(0),
        shippingTotal: money(0),
        grandTotal: money(0)
      });
      expect(validateOrderTotals(order)).toBe(true);
    });

    it("tolerates a difference within 0.01 between items and subtotal", () => {
      const order = makeOrder({ subtotal: money(30.005), grandTotal: money(34.005) });
      expect(validateOrderTotals(order)).toBe(true);
    });

    it("returns false when items do not sum to the subtotal", () => {
      const order = makeOrder({ subtotal: money(30.02), grandTotal: money(34.02) });
      expect(validateOrderTotals(order)).toBe(false);
    });

    it("returns false when grandTotal does not match the component totals", () => {
      const order = makeOrder({ grandTotal: money(40) });
      expect(validateOrderTotals(order)).toBe(false);
    });

    it("returns false when the grandTotal is off by more than 0.01", () => {
      const order = makeOrder({ grandTotal: money(34.02) });
      expect(validateOrderTotals(order)).toBe(false);
    });

    it("checks grand total using discount as a subtraction", () => {
      const order = makeOrder({ discountTotal: money(0), grandTotal: money(34) });
      expect(validateOrderTotals(order)).toBe(false);
    });
  });

  describe("getOrderSummaryLine", () => {
    it("formats id, user, item count and grand total", () => {
      const order = {
        id: "order_1",
        userId: "user_1",
        items: [{}, {}],
        grandTotal: money(34.5, "USD")
      } as unknown as Order;

      expect(getOrderSummaryLine(order)).toBe(
        "Order order_1 for User user_1: 2 items, Total: 34.5 USD"
      );
    });

    it("reports zero items for an empty order", () => {
      const order = {
        id: "order_2",
        userId: "user_2",
        items: [],
        grandTotal: money(0, "EUR")
      } as unknown as Order;

      expect(getOrderSummaryLine(order)).toBe(
        "Order order_2 for User user_2: 0 items, Total: 0 EUR"
      );
    });
  });
});
