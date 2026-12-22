import { Invoice } from './billing-types.js';

export function voidInvoice(invoice: Invoice): Invoice {
  if (invoice.status === 'paid') {
    throw new Error('Cannot void a paid invoice');
  }
  if (invoice.status === 'void') {
    throw new Error('Invoice is already void');
  }
  return {
    ...invoice,
    status: 'void'
  };
}

export function markUncollectible(invoice: Invoice): Invoice {
  if (invoice.status === 'paid') {
    throw new Error('Cannot mark a paid invoice as uncollectible');
  }
  if (invoice.status === 'uncollectible') {
    throw new Error('Invoice is already uncollectible');
  }
  return {
    ...invoice,
    status: 'uncollectible'
  };
}

export function getRemainingBalance(invoice: Invoice): number {
  const remaining = invoice.amountDueCents - invoice.amountPaidCents;
  return remaining < 0 ? 0 : remaining;
}
