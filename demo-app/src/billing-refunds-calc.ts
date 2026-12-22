export function calculateRefundAmount(
  paidAmountCents: number,
  unusedPercentage: number
): number {
  if (paidAmountCents < 0 || unusedPercentage < 0 || unusedPercentage > 100) {
    throw new Error('Invalid refund calculation parameters');
  }
  return Math.round((paidAmountCents * unusedPercentage) / 100);
}

export function validateRefundReason(reason: string): boolean {
  const allowedReasons = ['duplicate', 'fraudulent', 'requested_by_customer', 'other'];
  if (!allowedReasons.includes(reason)) {
    throw new Error('Invalid refund reason');
  }
  return true;
}

export function formatRefundReceipt(refundId: string, amountCents: number): string {
  if (!refundId) {
    throw new Error('Refund ID required');
  }
  const dollars = (amountCents / 100).toFixed(2);
  return `Refund receipt ${refundId}: $${dollars} returned`;
}
