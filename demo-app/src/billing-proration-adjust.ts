export function calculateProrationCreditsAndDebits(
  creditCents: number,
  debitCents: number
): { netBalanceCents: number; actionRequired: 'charge' | 'credit' | 'none' } {
  if (creditCents < 0 || debitCents < 0) {
    throw new Error('Credits and debits cannot be negative');
  }
  const net = debitCents - creditCents;
  if (net > 0) {
    return { netBalanceCents: net, actionRequired: 'charge' };
  } else if (net < 0) {
    return { netBalanceCents: Math.abs(net), actionRequired: 'credit' };
  }
  return { netBalanceCents: 0, actionRequired: 'none' };
}

export function validateProrationAdjustmentLimit(adjustmentCents: number, maxLimitCents: number): boolean {
  if (Math.abs(adjustmentCents) > maxLimitCents) {
    throw new Error('Proration adjustment exceeds maximum allowed limit');
  }
  return true;
}

export function formatAdjustmentSummary(netBalanceCents: number, action: string): string {
  const dollars = (netBalanceCents / 100).toFixed(2);
  return `Proration net balance: $${dollars} (${action})`;
}
