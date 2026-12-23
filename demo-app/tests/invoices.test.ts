import { describe, it, expect } from "vitest";
import {
  generateInvoice,
  formatInvoiceText,
  calculateInvoiceTaxPortion,
  validateInvoiceId,
  type Invoice,
} from "../src/invoices.js";
import type { Address, ID, Money, Order, OrderLineItem } from "../src/types.js";

const money = (amount: number, currency = "USD"): Money => ({ currency, amount });

const address: Address = {
  street: "1 Main St",
  city: "Springfield",
  state: "IL",
  country: "US",
};

const line = (name: string, quantity: number): OrderLineItem => ({
  productId: `P-${name}`,
  sku: `SKU-${name}`,
  name,
  unitPrice: money(10),
  quantity,
  total: money(10 * quantity),
});

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "ORD-1",
    userId: "USER-1",
    items: [],
    subtotal: money(0),
    discountTotal: money(0),
    taxTotal: money(0),
    shippingTotal: money(0),
    grandTotal: money(0),
    status: "pending",
    createdAt: "2025-01-01T00:00:00Z",
    shippingAddress: address,
    ...overrides,
  };
}

function makeInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: "INV-000001",
    orderId: "ORD-1",
    itemsSummary: "2x Widget",
    total: money(20),
    issuedAt: "2025-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("generateInvoice", () => {
  it("throws when the id is empty", () => {
    expect(() => generateInvoice("", makeOrder())).toThrow(
      "Invoice ID and Order required",
    );
  });

  it("throws when the id is undefined", () => {
    expect(() =>
      generateInvoice(undefined as unknown as ID, makeOrder()),
    ).toThrow("Invoice ID and Order required");
  });

  it("throws when the order is null", () => {
    expect(() =>
      generateInvoice("INV-000001", null as unknown as Order),
    ).toThrow("Invoice ID and Order required");
  });

  it("builds an invoice from the id and order", () => {
    const order = makeOrder({
      id: "ORD-42",
      items: [line("Widget", 2)],
      grandTotal: money(20),
    });

    const invoice = generateInvoice("INV-000042", order);

    expect(invoice).toEqual({
      id: "INV-000042",
      orderId: "ORD-42",
      itemsSummary: "2x Widget",
      total: money(20),
      issuedAt: "2025-01-01T00:00:00Z",
    });
  });

  it("joins multiple items with comma and space in order", () => {
    const order = makeOrder({
      items: [line("Widget", 2), line("Gadget", 1), line("Gizmo", 5)],
    });

    const invoice = generateInvoice("INV-000001", order);

    expect(invoice.itemsSummary).toBe("2x Widget, 1x Gadget, 5x Gizmo");
  });

  it("produces no separator for a single item", () => {
    const order = makeOrder({ items: [line("Widget", 3)] });

    expect(generateInvoice("INV-000001", order).itemsSummary).toBe(
      "3x Widget",
    );
  });

  it("produces an empty items summary when the order has no items", () => {
    const invoice = generateInvoice("INV-000001", makeOrder({ items: [] }));

    expect(invoice.itemsSummary).toBe("");
  });

  it("uses the order grand total as the invoice total", () => {
    const grandTotal = money(123.45, "EUR");
    const order = makeOrder({ grandTotal });

    const invoice = generateInvoice("INV-000001", order);

    expect(invoice.total).toBe(grandTotal);
  });

  it("always stamps the fixed issuedAt timestamp", () => {
    const first = generateInvoice("INV-000001", makeOrder());
    const second = generateInvoice(
      "INV-000002",
      makeOrder({ createdAt: "2030-06-15T12:00:00Z" }),
    );

    expect(first.issuedAt).toBe("2025-01-01T00:00:00Z");
    expect(second.issuedAt).toBe("2025-01-01T00:00:00Z");
  });
});

describe("formatInvoiceText", () => {
  it("renders the full invoice as multi-line text", () => {
    const invoice = makeInvoice({
      id: "INV-000001",
      orderId: "ORD-1",
      itemsSummary: "2x Widget, 1x Gadget",
      total: money(30, "USD"),
    });

    expect(formatInvoiceText(invoice)).toBe(
      "INVOICE #INV-000001\nOrder ID: ORD-1\nItems: 2x Widget, 1x Gadget\nTotal: 30 USD",
    );
  });

  it("includes the currency code from the total", () => {
    const invoice = makeInvoice({ total: money(9.5, "GBP") });

    expect(formatInvoiceText(invoice)).toContain("Total: 9.5 GBP");
  });

  it("leaves the items line empty when there is no item summary", () => {
    const invoice = makeInvoice({ itemsSummary: "" });

    expect(formatInvoiceText(invoice)).toContain("\nItems: \n");
  });
});

describe("calculateInvoiceTaxPortion", () => {
  it("throws when the tax rate is negative", () => {
    expect(() => calculateInvoiceTaxPortion(makeInvoice(), -1)).toThrow(
      "Tax rate cannot be negative",
    );
  });

  it("throws for a small negative fractional rate", () => {
    expect(() => calculateInvoiceTaxPortion(makeInvoice(), -0.01)).toThrow(
      "Tax rate cannot be negative",
    );
  });

  it("returns zero when the tax rate is zero", () => {
    const result = calculateInvoiceTaxPortion(
      makeInvoice({ total: money(100) }),
      0,
    );

    expect(result).toEqual({ currency: "USD", amount: 0 });
  });

  it("extracts tax from a tax-inclusive total", () => {
    // 110 total at 10% => 110 * 10 / 110 = 10
    const result = calculateInvoiceTaxPortion(
      makeInvoice({ total: money(110) }),
      10,
    );

    expect(result.amount).toBe(10);
  });

  it("computes the tax portion at 100% as half the total", () => {
    const result = calculateInvoiceTaxPortion(
      makeInvoice({ total: money(50) }),
      100,
    );

    expect(result.amount).toBe(25);
  });

  it("rounds a fractional result to two decimals (rounding up)", () => {
    // 100 * 10 / 110 = 9.0909... => 9.09
    const result = calculateInvoiceTaxPortion(
      makeInvoice({ total: money(100) }),
      10,
    );

    expect(result.amount).toBe(9.09);
  });

  it("rounds a fractional result to two decimals (rounding down)", () => {
    // 100 * 1 / 101 = 0.990099... => 0.99
    const result = calculateInvoiceTaxPortion(
      makeInvoice({ total: money(100) }),
      1,
    );

    expect(result.amount).toBe(0.99);
  });

  it("preserves the invoice currency", () => {
    const result = calculateInvoiceTaxPortion(
      makeInvoice({ total: money(110, "EUR") }),
      10,
    );

    expect(result).toEqual({ currency: "EUR", amount: 10 });
  });

  it("returns a fresh Money object with only currency and amount", () => {
    const invoice = makeInvoice({ total: money(25) });

    const result = calculateInvoiceTaxPortion(invoice, 25);

    expect(result).not.toBe(invoice.total);
    expect(Object.keys(result).sort()).toEqual(["amount", "currency"]);
  });
});

describe("validateInvoiceId", () => {
  it("accepts a well-formed INV-###### id", () => {
    expect(validateInvoiceId("INV-000001")).toBe(true);
    expect(validateInvoiceId("INV-999999")).toBe(true);
  });

  it("accepts an id surrounded by whitespace after trimming", () => {
    expect(validateInvoiceId("  INV-123456  ")).toBe(true);
    expect(validateInvoiceId("INV-123456\n")).toBe(true);
  });

  it("rejects an empty string", () => {
    expect(validateInvoiceId("")).toBe(false);
  });

  it("rejects a non-string value", () => {
    expect(validateInvoiceId(null as unknown as string)).toBe(false);
    expect(validateInvoiceId(undefined as unknown as string)).toBe(false);
    expect(validateInvoiceId(123456 as unknown as string)).toBe(false);
  });

  it("rejects a lowercase prefix", () => {
    expect(validateInvoiceId("inv-123456")).toBe(false);
  });

  it("rejects a missing hyphen", () => {
    expect(validateInvoiceId("INV123456")).toBe(false);
  });

  it("rejects a digit count other than six", () => {
    expect(validateInvoiceId("INV-12345")).toBe(false);
    expect(validateInvoiceId("INV-1234567")).toBe(false);
  });

  it("rejects non-digit characters in the number part", () => {
    expect(validateInvoiceId("INV-12A456")).toBe(false);
  });

  it("rejects inner whitespace between prefix and digits", () => {
    expect(validateInvoiceId("INV- 123456")).toBe(false);
  });

  it("rejects a wrong prefix", () => {
    expect(validateInvoiceId("ORD-123456")).toBe(false);
  });
});
