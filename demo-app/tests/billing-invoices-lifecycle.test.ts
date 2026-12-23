import { describe, it, expect } from 'vitest';
import { createInvoiceRecord, finalizeInvoice, recordInvoicePayment } from '../src/billing-invoices-lifecycle.js';
import { Invoice } from '../src/billing-types.js';

describe('billing-invoices-lifecycle', () => {
  describe('createInvoiceRecord', () => {
    it('should create a draft invoice', () => {
      const invoice = createInvoiceRecord('inv-1', 'sub-1', 1000, 1700000000);
      expect(invoice).toEqual({
        id: 'inv-1',
        subscriptionId: 'sub-1',
        amountDueCents: 1000,
        amountPaidCents: 0,
        status: 'draft',
        dueDate: 1700000000
      });
    });

    it('should throw an error if id or subscriptionId is missing', () => {
      expect(() => createInvoiceRecord('', 'sub-1', 1000, 1700000000)).toThrow('ID and subscription ID are required');
      expect(() => createInvoiceRecord('inv-1', '', 1000, 1700000000)).toThrow('ID and subscription ID are required');
    });

    it('should throw an error if amount is negative', () => {
      expect(() => createInvoiceRecord('inv-1', 'sub-1', -1, 1700000000)).toThrow('Invoice amount cannot be negative');
    });
  });

  describe('finalizeInvoice', () => {
    it('should transition draft invoice to open', () => {
      const draft: Invoice = {
        id: 'inv-1',
        subscriptionId: 'sub-1',
        amountDueCents: 1000,
        amountPaidCents: 0,
        status: 'draft',
        dueDate: 1700000000
      };
      const open = finalizeInvoice(draft);
      expect(open.status).toBe('open');
    });

    it('should throw if status is not draft', () => {
      const open: Invoice = {
        id: 'inv-1',
        subscriptionId: 'sub-1',
        amountDueCents: 1000,
        amountPaidCents: 0,
        status: 'open',
        dueDate: 1700000000
      };
      expect(() => finalizeInvoice(open)).toThrow('Only draft invoices can be finalized');
    });

    it('should throw if amount due is 0 or less', () => {
      const draft: Invoice = {
        id: 'inv-1',
        subscriptionId: 'sub-1',
        amountDueCents: 0,
        amountPaidCents: 0,
        status: 'draft',
        dueDate: 1700000000
      };
      expect(() => finalizeInvoice(draft)).toThrow('Invoice amount due must be positive to finalize');
    });
  });

  describe('recordInvoicePayment', () => {
    it('should update paid amount and status', () => {
      const open: Invoice = {
        id: 'inv-1',
        subscriptionId: 'sub-1',
        amountDueCents: 1000,
        amountPaidCents: 0,
        status: 'open',
        dueDate: 1700000000
      };
      const result = recordInvoicePayment(open, 500);
      expect(result.amountPaidCents).toBe(500);
      expect(result.status).toBe('open');
    });

    it('should mark as paid when fully paid', () => {
      const open: Invoice = {
        id: 'inv-1',
        subscriptionId: 'sub-1',
        amountDueCents: 1000,
        amountPaidCents: 500,
        status: 'open',
        dueDate: 1700000000
      };
      const result = recordInvoicePayment(open, 500);
      expect(result.amountPaidCents).toBe(1000);
      expect(result.status).toBe('paid');
    });

    it('should throw if invoice is not open', () => {
      const paid: Invoice = {
        id: 'inv-1',
        subscriptionId: 'sub-1',
        amountDueCents: 1000,
        amountPaidCents: 1000,
        status: 'paid',
        dueDate: 1700000000
      };
      expect(() => recordInvoicePayment(paid, 100)).toThrow('Can only pay open invoices');
    });

    it('should throw if payment amount is not positive', () => {
      const open: Invoice = {
        id: 'inv-1',
        subscriptionId: 'sub-1',
        amountDueCents: 1000,
        amountPaidCents: 0,
        status: 'open',
        dueDate: 1700000000
      };
      expect(() => recordInvoicePayment(open, 0)).toThrow('Payment amount must be positive');
      expect(() => recordInvoicePayment(open, -100)).toThrow('Payment amount must be positive');
    });
  });
});
