import { Cart, Address, Order, OrderLineItem, Money, ID } from './types.js';

export function createOrder(
  id: ID,
  userId: ID,
  cart: Cart,
  subtotal: Money,
  discountTotal: Money,
  taxTotal: Money,
  shippingTotal: Money,
  shippingAddress: Address
): Order {
  if (!id || !userId) {
    throw new Error('Order ID and User ID are required');
  }
  if (!cart.items || cart.items.length === 0) {
    throw new Error('Cannot create order from empty cart');
  }

  const items: ReadonlyArray<OrderLineItem> = cart.items.map(ci => {
    const unitPrice = ci.product.price;
    const lineAmt = unitPrice.amount * ci.quantity;
    return {
      productId: ci.product.id,
      sku: ci.product.sku,
      name: ci.product.name,
      unitPrice,
      quantity: ci.quantity,
      total: { currency: unitPrice.currency, amount: Math.round(lineAmt * 100) / 100 }
    };
  });

  const grandAmount = subtotal.amount - discountTotal.amount + taxTotal.amount + shippingTotal.amount;
  const grandTotal: Money = {
    currency: subtotal.currency,
    amount: Math.round(grandAmount * 100) / 100
  };

  return {
    id,
    userId,
    items,
    subtotal,
    discountTotal,
    taxTotal,
    shippingTotal,
    grandTotal,
    status: 'pending',
    createdAt: '2025-01-01T00:00:00Z', // static date string per rules
    shippingAddress
  };
}

export function validateOrderTotals(order: Order): boolean {
  const calculatedSubtotal = order.items.reduce((acc, item) => acc + item.total.amount, 0);
  if (Math.abs(calculatedSubtotal - order.subtotal.amount) > 0.01) {
    return false;
  }
  const expectedGrand = order.subtotal.amount - order.discountTotal.amount + order.taxTotal.amount + order.shippingTotal.amount;
  if (Math.abs(expectedGrand - order.grandTotal.amount) > 0.01) {
    return false;
  }
  return true;
}

export function getOrderSummaryLine(order: Order): string {
  return `Order ${order.id} for User ${order.userId}: ${order.items.length} items, Total: ${order.grandTotal.amount} ${order.grandTotal.currency}`;
}
