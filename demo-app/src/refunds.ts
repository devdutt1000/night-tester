import { Order, Money } from './types.js';

export function calculateRefundAmount(order: Order, itemsToRefundIndices: ReadonlyArray<number>): Money {
  if (!order || !order.items) {
    throw new Error('Invalid order');
  }
  if (!itemsToRefundIndices || itemsToRefundIndices.length === 0) {
    throw new Error('No items selected for refund');
  }

  let refundTotal = 0;
  const currency = order.grandTotal.currency;

  for (const idx of itemsToRefundIndices) {
    if (idx < 0 || idx >= order.items.length) {
      throw new Error(`Item index ${idx} out of range`);
    }
    refundTotal += order.items[idx].total.amount;
  }

  return {
    currency,
    amount: Math.round(refundTotal * 100) / 100
  };
}

export function validateRefundEligibility(order: Order): boolean {
  if (order.status !== 'delivered' && order.status !== 'shipped') {
    return false;
  }
  return true;
}

export function computeRestockingFee(refundAmount: Money, feePercent: number): Money {
  if (feePercent < 0 || feePercent > 100) {
    throw new Error('Restocking fee percent must be between 0 and 100');
  }
  const fee = (refundAmount.amount * feePercent) / 100;
  return {
    currency: refundAmount.currency,
    amount: Math.round(fee * 100) / 100
  };
}

export function generateRefundReceiptText(refundId: string, amount: Money): string {
  if (!refundId) {
    throw new Error('Refund ID required');
  }
  return `Refund Receipt [${refundId}]: Amount ${amount.amount} ${amount.currency}`;
}
