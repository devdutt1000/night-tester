export interface CurrencyInfo {
  readonly code: string;
  readonly symbol: string;
  readonly decimalPlaces: number;
}

export function getSupportedCurrencies(): ReadonlyArray<CurrencyInfo> {
  return [
    { code: 'USD', symbol: '$', decimalPlaces: 2 },
    { code: 'EUR', symbol: '€', decimalPlaces: 2 },
    { code: 'GBP', symbol: '£', decimalPlaces: 2 },
    { code: 'JPY', symbol: '¥', decimalPlaces: 0 }
  ];
}

export function formatCurrencyAmount(amount: number, currencyCode: string): string {
  const currencies = getSupportedCurrencies();
  const found = currencies.find(c => c.code === currencyCode.toUpperCase());
  if (!found) {
    throw new Error(`Unsupported currency code: ${currencyCode}`);
  }

  const fixed = amount.toFixed(found.decimalPlaces);
  return `${found.symbol}${fixed}`;
}

export function parseCurrencySymbol(symbol: string): string {
  switch (symbol.trim()) {
    case '$': return 'USD';
    case '€': return 'EUR';
    case '£': return 'GBP';
    case '¥': return 'JPY';
    default:
      throw new Error(`Unknown currency symbol: ${symbol}`);
  }
}

export function validateCurrencyCode(code: string): boolean {
  if (!code || typeof code !== 'string') {
    return false;
  }
  const upper = code.trim().toUpperCase();
  const currencies = getSupportedCurrencies();
  return currencies.some(c => c.code === upper);
}
