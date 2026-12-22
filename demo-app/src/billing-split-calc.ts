export function validateBillingCurrencyPrecision(amountCents: number): boolean {
  if (!Number.isInteger(amountCents)) {
    throw new Error('Amount in cents must be an integer');
  }
  return true;
}

export function computePercentageSplit(totalCents: number, percentage: number): { primaryCents: number; remainderCents: number } {
  if (totalCents < 0 || percentage < 0 || percentage > 100) {
    throw new Error('Invalid percentage split parameters');
  }
  validateBillingCurrencyPrecision(totalCents);
  const primary = Math.round((totalCents * percentage) / 100);
  const remainder = totalCents - primary;
  return {
    primaryCents: primary,
    remainderCents: remainder
  };
}

export function formatPercentageSplitSummary(percentage: number, primaryCents: number, remainderCents: number): string {
  const pDollars = (primaryCents / 100).toFixed(2);
  const rDollars = (remainderCents / 100).toFixed(2);
  return `Split at ${percentage}%: primary $${pDollars}, remainder $${rDollars}`;
}
