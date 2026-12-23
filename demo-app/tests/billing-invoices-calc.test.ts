import { describe, it, expect } from 'vitest';
import { calculateInvoiceTax, applyDiscountToInvoice, isInvoiceOverdue } from '../src/billing-invoices-calc.js';
import { Invoice } from '../src/billing-types.js';

describe('billing-invoices-calc', () => {
  describe('calculateInvoiceTax', () => {
    it('should calculate tax correctly', () => {
      expect(calculateInvoiceTax(10000, 1000)).toBe(1000);
      expect(calculateInvoiceTax(5000, 500)).toBe(250);
      expect(calculateInvoiceTax(1234, 750)).toBe(93);
    });

    it('should throw an error for negative inputs', () => {
      expect(() => calculateInvoiceTax(-1, 1000)).toThrow('Subtotal and tax rate cannot be negative');
      expect(() => calculateInvoiceTax(1000, -1)).toThrow('Subtotal and tax rate cannot be negative');
    });
  });

  describe('applyDiscountToInvoice', () => {
    const baseInvoice: Invoice = {
      id: 'inv-1',
      subscriptionId: 'sub-1',
      amountDueCents: 1000,
      amountPaidCents: 0,
      status: 'draft',
      dueDate: 1000000,
    };

    it('should apply discount to draft invoices', () => {
      const result = applyDiscountToInvoice({ ...baseInvoice, status: 'draft' }, 200);
      expect(result.amountDueCents).toBe(800);
    });

    it('should apply discount to open invoices', () => {
      const result = applyDiscountToInvoice({ ...baseInvoice, status: 'open' }, 200);
      expect(result.amountDueCents).toBe(800);
    });

    it('should throw error for closed invoices', () => {
      expect(() => applyDiscountToInvoice({ ...baseInvoice, status: 'paid' }, 200)).toThrow('Cannot modify discounts on closed invoices');
      expect(() => applyDiscountToInvoice({ ...baseInvoice, status: 'void' }, 200)).toThrow('Cannot modify discounts on closed invoices');
    });

    it('should throw error for negative discount', () => {
      expect(() => applyDiscountToInvoice(baseInvoice, -1)).toThrow('Discount cannot be negative');
    });

    it('should throw error if discount exceeds amount due', () => {
      expect(() => applyDiscountToInvoice(baseInvoice, 1001)).toThrow('Discount cannot exceed amount due');
    });
  });

  describe('isInvoiceOverdue', () => {
    const baseInvoice: Invoice = {
      id: 'inv-1',
      subscriptionId: 'sub-1',
      amountDueCents: 1000,
      amountPaidCents: 0,
      status: 'open',
      dueDate: 1000,
    };

    it('should return false for paid, void, or uncollectible invoices', () => {
      expect(isInvoiceOverdue({ ...baseInvoice, status: 'paid' }, 2000)).toBe(false);
      expect(isInvoiceOverdue({ ...baseInvoice, status: 'void' }, 2000)).toBe(false);
      expect(isInvoiceOverdue({ ...baseInvoice, status: 'uncollectible' }, 2000)).toBe(false);
    });

    it('should return true if current time > due date', () => {
      expect(isInvoiceOverdue(baseInvoice, 1001)).toBe(true);
    });

    it('should return false if current time <= due date', () => {
      expect(isInvoiceOverdue(baseInvoice, 1000)).toBe(false);
      expect(isInvoiceOverdue(baseInvoice, 999)).toBe(false);
    });
  });
});
