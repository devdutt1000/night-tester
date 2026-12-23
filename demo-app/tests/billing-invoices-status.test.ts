import { describe, it, expect } from 'vitest';
import { voidInvoice, markUncollectible, getRemainingBalance } from '../src/billing-invoices-status.js';
import { Invoice } from '../src/billing-types.js';

describe('billing-invoices-status', () => {
  const baseInvoice: Invoice = {
    id: 'inv_123',
    subscriptionId: 'sub_123',
    amountDueCents: 1000,
    amountPaidCents: 0,
    status: 'open',
    dueDate: 1234567890,
  };

  describe('voidInvoice', () => {
    it('should void an open invoice', () => {
      const invoice = { ...baseInvoice, status: 'open' as const };
      const result = voidInvoice(invoice);
      expect(result.status).toBe('void');
    });

    it('should void a draft invoice', () => {
      const invoice = { ...baseInvoice, status: 'draft' as const };
      const result = voidInvoice(invoice);
      expect(result.status).toBe('void');
    });

    it('should throw error when voiding a paid invoice', () => {
      const invoice = { ...baseInvoice, status: 'paid' as const };
      expect(() => voidInvoice(invoice)).toThrow('Cannot void a paid invoice');
    });

    it('should throw error when invoice is already void', () => {
      const invoice = { ...baseInvoice, status: 'void' as const };
      expect(() => voidInvoice(invoice)).toThrow('Invoice is already void');
    });
  });

  describe('markUncollectible', () => {
    it('should mark an open invoice as uncollectible', () => {
      const invoice = { ...baseInvoice, status: 'open' as const };
      const result = markUncollectible(invoice);
      expect(result.status).toBe('uncollectible');
    });

    it('should throw error when marking a paid invoice as uncollectible', () => {
      const invoice = { ...baseInvoice, status: 'paid' as const };
      expect(() => markUncollectible(invoice)).toThrow('Cannot mark a paid invoice as uncollectible');
    });

    it('should throw error when invoice is already uncollectible', () => {
      const invoice = { ...baseInvoice, status: 'uncollectible' as const };
      expect(() => markUncollectible(invoice)).toThrow('Invoice is already uncollectible');
    });
  });

  describe('getRemainingBalance', () => {
    it('should return full amount when no payment made', () => {
      const invoice = { ...baseInvoice, amountDueCents: 1000, amountPaidCents: 0 };
      expect(getRemainingBalance(invoice)).toBe(1000);
    });

    it('should return remaining amount when partial payment made', () => {
      const invoice = { ...baseInvoice, amountDueCents: 1000, amountPaidCents: 400 };
      expect(getRemainingBalance(invoice)).toBe(600);
    });

    it('should return 0 when full payment made', () => {
      const invoice = { ...baseInvoice, amountDueCents: 1000, amountPaidCents: 1000 };
      expect(getRemainingBalance(invoice)).toBe(0);
    });

    it('should return 0 when overpaid', () => {
      const invoice = { ...baseInvoice, amountDueCents: 1000, amountPaidCents: 1200 };
      expect(getRemainingBalance(invoice)).toBe(0);
    });
  });
});
