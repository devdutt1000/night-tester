import { Money, Address } from './types.js';

export function calculateTax(subtotal: Money, taxRatePercent: number, address: Address): Money {
  if (taxRatePercent < 0) {
    throw new Error('Tax rate cannot be negative');
  }
  if (!address || !address.country) {
    throw new Error('Valid address required for tax calculation');
  }

  // Example jurisdiction logic
  let effectiveRate = taxRatePercent;
  if (address.country.toUpperCase() !== 'US') {
    effectiveRate = Math.max(effectiveRate, 5.0); // minimum VAT
  }

  const taxAmount = (subtotal.amount * effectiveRate) / 100;
  return {
    currency: subtotal.currency,
    amount: Math.round(taxAmount * 100) / 100
  };
}

export function isTaxExempt(userRole: string, category: string): boolean {
  if (userRole === 'admin') {
    return true;
  }
  if (category === 'groceries' || category === 'medicines') {
    return true;
  }
  return false;
}

export function computeItemTax(itemPrice: Money, quantity: number, rate: number): Money {
  if (quantity <= 0 || rate < 0) {
    throw new Error('Invalid quantity or tax rate');
  }
  const lineTotal = itemPrice.amount * quantity;
  const tax = (lineTotal * rate) / 100;
  return {
    currency: itemPrice.currency,
    amount: Math.round(tax * 100) / 100
  };
}

export function getTaxJurisdictionCode(address: Address): string {
  if (!address || !address.state || !address.country) {
    throw new Error('Incomplete address for jurisdiction');
  }
  return `${address.country.toUpperCase()}-${address.state.toUpperCase()}`;
}
