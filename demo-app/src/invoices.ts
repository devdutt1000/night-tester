import { Order, ID, Money } from './types.js';

export interface Invoice {
  readonly id: ID;
  readonly orderId: ID;
  readonly itemsSummary: string;
  readonly total: Money;
  readonly issuedAt: string;
}

export function generateInvoice(id: ID, order: Order): Invoice {
  if (!id || !order) {
    throw new Error('Invoice ID and Order required');
  }

  const itemsSummary = order.items.map(i => `${i.quantity}x ${i.name}`).join(', ');
  return {
    id,
    orderId: order.id,
    itemsSummary,
    total: order.grandTotal,
    issuedAt: '2025-01-01T00:00:00Z'
  };
}

export function formatInvoiceText(invoice: Invoice): string {
  return `INVOICE #${invoice.id}\nOrder ID: ${invoice.orderId}\nItems: ${invoice.itemsSummary}\nTotal: ${invoice.total.amount} ${invoice.total.currency}`;
}

export function calculateInvoiceTaxPortion(invoice: Invoice, taxRatePercent: number): Money {
  if (taxRatePercent < 0) {
    throw new Error('Tax rate cannot be negative');
  }
  const portion = (invoice.total.amount * taxRatePercent) / (100 + taxRatePercent);
  return {
    currency: invoice.total.currency,
    amount: Math.round(portion * 100) / 100
  };
}

export function validateInvoiceId(invoiceId: string): boolean {
  if (!invoiceId || typeof invoiceId !== 'string') return false;
  return /^INV-\d{6}$/.test(invoiceId.trim());
}
