import { CustomerProfile, PromotionResult } from './promotions-types.js';

export function evaluateCustomerSegmentDiscount(customer: CustomerProfile, targetTier: string, discountPercent: number, subtotal: number): PromotionResult {
  if (!customer || !targetTier || subtotal < 0) {
    throw new Error('Invalid customer segment parameters');
  }

  if (customer.tier !== targetTier && !customer.tags.includes(targetTier)) {
    return {
      promotionId: 'segment-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Customer does not match target segment'
    };
  }

  const discountAmount = (subtotal * discountPercent) / 100;

  return {
    promotionId: `segment-${targetTier}`,
    discountAmount,
    freeShipping: customer.tier === 'vip',
    freeItemIds: [],
    message: `Segment promotion for ${targetTier} applied`
  };
}

export function isVipCustomer(customer: CustomerProfile): boolean {
  if (!customer) {
    throw new Error('Customer profile required');
  }
  return customer.tier === 'vip' || customer.totalSpent > 10000;
}

export function filterCustomersByMinimumSpend(customers: CustomerProfile[], minSpend: number): CustomerProfile[] {
  if (!customers || minSpend < 0) {
    throw new Error('Invalid customer list or minSpend');
  }
  return customers.filter(c => c.totalSpent >= minSpend);
}
