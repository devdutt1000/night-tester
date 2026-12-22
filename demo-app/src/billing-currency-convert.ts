export function calculateCurrencyConversion(
  amountCents: number,
  exchangeRate: number
): number {
  if (amountCents < 0 || exchangeRate <= 0) {
    throw new Error('Amount and exchange rate must be positive');
  }
  return Math.round(amountCents * exchangeRate);
}

export function validateCurrencyCode(currencyCode: string): boolean {
  const supported = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'];
  if (!supported.includes(currencyCode.toUpperCase())) {
    throw new Error(`Unsupported currency code: ${currencyCode}`);
  }
  return true;
}

export function formatCurrencyDisplay(amountCents: number, currencyCode: string): string {
  validateCurrencyCode(currencyCode);
  const dollars = (amountCents / 100).toFixed(2);
  return `${currencyCode} ${dollars}`;
}
