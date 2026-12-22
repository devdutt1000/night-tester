export function calculateTaxAmount(subtotalCents: number, taxRatePercentage: number): number {
  if (subtotalCents < 0 || taxRatePercentage < 0) {
    throw new Error('Subtotal and tax rate cannot be negative');
  }
  return Math.round((subtotalCents * taxRatePercentage) / 100);
}

export function validateTaxId(taxId: string): boolean {
  if (!taxId || taxId.trim().length < 5) {
    throw new Error('Tax ID format is invalid');
  }
  return true;
}

export function determineTaxJurisdiction(countryCode: string, stateCode?: string): string {
  if (!countryCode || countryCode.length !== 2) {
    throw new Error('Valid 2-letter country code required');
  }
  if (countryCode === 'US' && !stateCode) {
    throw new Error('State code required for US tax jurisdiction');
  }
  return stateCode ? `${countryCode}-${stateCode}` : countryCode;
}
