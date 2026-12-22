import { Invoice } from './billing-types.js';

export function calculateInvoiceTax(subtotalCents: number, taxRateBasisPoints: number): number {
  if (subtotalCents < 0 || taxRateBasisPoints < 0) {
    throw new Error('Subtotal and tax rate cannot be negative');
  }
  return Math.round((subtotalCents * taxRateBasisPoints) / 10000);
}

export function applyDiscountToInvoice(invoice: Invoice, discountCents: number): Invoice {
  if (invoice.status !== 'draft' && invoice.status !== 'open') {
    throw new Error('Cannot modify discounts on closed invoices');
  }
  if (discountCents < 0) {
    throw new Error('Discount cannot be negative');
  }
  if (discountCents > invoice.amountDueCents) {
    throw new Error('Discount cannot exceed amount due');
  }
  return {
    ...invoice,
    amountDueCents: invoice.amountDueCents - discountCents
  };
}

export function isInvoiceOverdue(invoice: Invoice, currentTimestamp: number): boolean {
  if (invoice.status === 'paid' || invoice.status === 'void' || invoice.status === 'uncollectible') {
    return false;
  }
  return currentTimestamp > invoice.dueDate;
}
