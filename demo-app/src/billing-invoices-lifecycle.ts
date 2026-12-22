import { Invoice } from './billing-types.js';

export function createInvoiceRecord(
  id: string,
  subscriptionId: string,
  amountCents: number,
  dueDateTimestamp: number
): Invoice {
  if (!id || !subscriptionId) {
    throw new Error('ID and subscription ID are required');
  }
  if (amountCents < 0) {
    throw new Error('Invoice amount cannot be negative');
  }
  return {
    id,
    subscriptionId,
    amountDueCents: amountCents,
    amountPaidCents: 0,
    status: 'draft',
    dueDate: dueDateTimestamp
  };
}

export function finalizeInvoice(invoice: Invoice): Invoice {
  if (invoice.status !== 'draft') {
    throw new Error('Only draft invoices can be finalized');
  }
  if (invoice.amountDueCents <= 0) {
    throw new Error('Invoice amount due must be positive to finalize');
  }
  return {
    ...invoice,
    status: 'open'
  };
}

export function recordInvoicePayment(invoice: Invoice, paymentCents: number): Invoice {
  if (invoice.status !== 'open') {
    throw new Error('Can only pay open invoices');
  }
  if (paymentCents <= 0) {
    throw new Error('Payment amount must be positive');
  }
  const newPaid = invoice.amountPaidCents + paymentCents;
  const newStatus = newPaid >= invoice.amountDueCents ? 'paid' : 'open';
  return {
    ...invoice,
    amountPaidCents: newPaid,
    status: newStatus
  };
}
