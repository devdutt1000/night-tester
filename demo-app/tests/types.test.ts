import { describe, it, expect } from 'vitest';
import type {
  ID,
  Money,
  Address,
  Product,
  CartItem,
  Cart,
  OrderLineItem,
  Order,
  Coupon,
  Review,
  User,
  GiftCard,
  InventoryItem,
  Invoice,
  LoyaltyAccount,
  PageResult,
  PasswordStrengthResult,
  PaymentDetails,
  RatingSummary,
  ReturnRequest,
  Wishlist,
  SalesMetrics,
  CurrencyInfo,
} from '../src/types.js';

// src/types.ts exports only type declarations (no runtime functions, branches,
// or thrown errors). These tests check the declared shapes by building typed
// fixtures; `tsc --noEmit` enforces the compile-time contract.

const money = (amount: number, currency = 'USD'): Money => ({ currency, amount });

const address: Address = {
  street: '1 Main St',
  city: 'Springfield',
  state: 'IL',
  country: 'US',
};

const product: Product = {
  id: 'p1',
  sku: 'SKU-1',
  name: 'Widget',
  description: 'A widget',
  price: money(10),
  category: 'tools',
  weightKg: 0.5,
};

describe('types', () => {
  describe('ID and Money', () => {
    it('ID is a string identifier', () => {
      const id: ID = 'abc';
      expect(typeof id).toBe('string');
    });

    it('Money carries currency and numeric amount', () => {
      const m: Money = money(12.5, 'EUR');
      expect(m).toEqual({ currency: 'EUR', amount: 12.5 });
    });
  });

  describe('Address', () => {
    it('accepts required fields only', () => {
      expect(address.postalCode).toBeUndefined();
      expect(address.zipCode).toBeUndefined();
    });

    it('accepts optional postalCode and zipCode', () => {
      const a: Address = { ...address, postalCode: '62701', zipCode: '62701' };
      expect(a.postalCode).toBe('62701');
      expect(a.zipCode).toBe('62701');
    });
  });

  describe('Product and cart types', () => {
    it('Product holds a Money price', () => {
      expect(product.price.amount).toBe(10);
    });

    it('CartItem wraps a Product with a quantity', () => {
      const item: CartItem = { product, quantity: 2 };
      expect(item.quantity).toBe(2);
      expect(item.product.sku).toBe('SKU-1');
    });

    it('Cart holds readonly items', () => {
      const cart: Cart = { id: 'c1', userId: 'u1', items: [{ product, quantity: 1 }] };
      expect(cart.items).toHaveLength(1);
    });

    it('Cart accepts an empty items list', () => {
      const cart: Cart = { id: 'c2', userId: 'u1', items: [] };
      expect(cart.items).toHaveLength(0);
    });
  });

  describe('Order', () => {
    const line: OrderLineItem = {
      productId: 'p1',
      sku: 'SKU-1',
      name: 'Widget',
      unitPrice: money(10),
      quantity: 2,
      total: money(20),
    };

    it('OrderLineItem total equals unitPrice times quantity in this fixture', () => {
      expect(line.total.amount).toBe(line.unitPrice.amount * line.quantity);
    });

    it.each(['pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const)(
      'Order accepts status "%s"',
      (status) => {
        const order: Order = {
          id: 'o1',
          userId: 'u1',
          items: [line],
          subtotal: money(20),
          discountTotal: money(0),
          taxTotal: money(0),
          shippingTotal: money(0),
          grandTotal: money(20),
          status,
          createdAt: '2026-01-01T00:00:00Z',
          shippingAddress: address,
        };
        expect(order.status).toBe(status);
      },
    );
  });

  describe('Coupon', () => {
    it('accepts code and active only', () => {
      const c: Coupon = { code: 'SAVE', active: true };
      expect(c.discountPercent).toBeUndefined();
      expect(c.discountAmount).toBeUndefined();
      expect(c.minOrderAmount).toBeUndefined();
    });

    it('accepts percent or amount discounts with a minimum order', () => {
      const c: Coupon = {
        code: 'BIG',
        active: false,
        discountPercent: 15,
        discountAmount: money(5),
        minOrderAmount: money(50),
      };
      expect(c.active).toBe(false);
      expect(c.discountPercent).toBe(15);
      expect(c.minOrderAmount?.amount).toBe(50);
    });
  });

  describe('User', () => {
    it.each(['customer', 'admin', 'guest'] as const)('accepts role "%s"', (role) => {
      const u: User = { id: 'u1', email: 'a@b.c', name: 'A', role };
      expect(u.role).toBe(role);
    });

    it('allows role to be omitted', () => {
      const u: User = { id: 'u1', email: 'a@b.c', name: 'A' };
      expect(u.role).toBeUndefined();
    });
  });

  describe('GiftCard, InventoryItem, Invoice, LoyaltyAccount', () => {
    it('GiftCard active is optional', () => {
      const g: GiftCard = { code: 'GC1', balance: money(25) };
      expect(g.active).toBeUndefined();
    });

    it('InventoryItem warehouseLocation is optional', () => {
      const i: InventoryItem = { productId: 'p1', stockQuantity: 3 };
      expect(i.warehouseLocation).toBeUndefined();
    });

    it('Invoice optional fields may be omitted', () => {
      const inv: Invoice = { id: 'i1', orderId: 'o1', total: money(20) };
      expect(inv.itemsSummary).toBeUndefined();
      expect(inv.issuedAt).toBeUndefined();
    });

    it.each(['bronze', 'silver', 'gold', 'platinum'] as const)(
      'LoyaltyAccount accepts tier "%s"',
      (tier) => {
        const l: LoyaltyAccount = { userId: 'u1', points: 100, tier };
        expect(l.tier).toBe(tier);
      },
    );
  });

  describe('PageResult<T>', () => {
    it('is generic over the item type', () => {
      const page: PageResult<number> = {
        items: [1, 2],
        totalCount: 5,
        page: 1,
        pageSize: 2,
        totalPages: 3,
      };
      expect(page.items).toEqual([1, 2]);
      expect(page.totalPages).toBe(3);
    });
  });

  describe('PasswordStrengthResult', () => {
    it('holds score, validity and feedback messages', () => {
      const r: PasswordStrengthResult = { score: 2, valid: false, feedback: ['Too short'] };
      expect(r.valid).toBe(false);
      expect(r.feedback).toEqual(['Too short']);
    });
  });

  describe('PaymentDetails', () => {
    it('cardholderName is optional', () => {
      const p: PaymentDetails = {
        cardNumber: '4111111111111111',
        expiryMonth: 12,
        expiryYear: 2030,
        cvv: '123',
      };
      expect(p.cardholderName).toBeUndefined();
    });
  });

  describe('Review, RatingSummary, ReturnRequest, Wishlist', () => {
    it('Review holds a numeric rating', () => {
      const r: Review = {
        id: 'r1',
        productId: 'p1',
        userId: 'u1',
        rating: 4,
        comment: 'Good',
        createdAt: '2026-01-01T00:00:00Z',
      };
      expect(r.rating).toBe(4);
    });

    it('RatingSummary holds average and count', () => {
      const s: RatingSummary = { productId: 'p1', averageRating: 4.5, totalReviews: 2 };
      expect(s.totalReviews).toBe(2);
    });

    it.each(['requested', 'approved', 'rejected', 'completed'] as const)(
      'ReturnRequest accepts status "%s"',
      (status) => {
        const rr: ReturnRequest = { id: 'rr1', orderId: 'o1', reason: 'Damaged', status };
        expect(rr.status).toBe(status);
      },
    );

    it('Wishlist holds Product entries', () => {
      const w: Wishlist = { id: 'w1', userId: 'u1', products: [product] };
      expect(w.products[0].id).toBe('p1');
    });
  });

  describe('SalesMetrics and CurrencyInfo', () => {
    it('SalesMetrics holds order count, revenue and average', () => {
      const m: SalesMetrics = { totalOrders: 2, totalRevenue: 40, averageOrderValue: 20 };
      expect(m.averageOrderValue).toBe(m.totalRevenue / m.totalOrders);
    });

    it('CurrencyInfo holds code, symbol and name', () => {
      const c: CurrencyInfo = { code: 'USD', symbol: '$', name: 'US Dollar' };
      expect(c).toEqual({ code: 'USD', symbol: '$', name: 'US Dollar' });
    });
  });
});
