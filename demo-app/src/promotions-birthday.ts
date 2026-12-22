import { CustomerProfile, PromotionResult } from './promotions-types.js';

export function evaluateBirthdayDiscount(customer: CustomerProfile, todayString: string, discountPercent: number, subtotal: number): PromotionResult {
  if (!customer || !todayString || discountPercent < 0 || subtotal < 0) {
    throw new Error('Invalid birthday discount parameters');
  }

  const birthdate = customer.tags.find(t => t.startsWith('birthdate:'))?.replace('birthdate:', '');
  if (!birthdate) {
    return {
      promotionId: 'birthday-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'No birthdate recorded for customer'
    };
  }

  const today = new Date(todayString);
  const bday = new Date(birthdate);

  if (isNaN(today.getTime()) || isNaN(bday.getTime())) {
    throw new Error('Invalid date format');
  }

  const isBirthdayMatch = today.getMonth() === bday.getMonth() && today.getDate() === bday.getDate();

  if (!isBirthdayMatch) {
    return {
      promotionId: 'birthday-none',
      discountAmount: 0,
      freeShipping: false,
      freeItemIds: [],
      message: 'Today is not the customer birthday'
    };
  }

  const discountAmount = (subtotal * discountPercent) / 100;

  return {
    promotionId: 'birthday-discount-applied',
    discountAmount,
    freeShipping: true,
    freeItemIds: [],
    message: `Birthday discount of ${discountPercent}% applied`
  };
}

export function validateBirthdateTag(tag: string): boolean {
  if (!tag.startsWith('birthdate:')) {
    return false;
  }
  const dateStr = tag.replace('birthdate:', '');
  const d = new Date(dateStr);
  return !isNaN(d.getTime());
}

export function calculateBirthdayDiscountValue(subtotal: number, percent: number): number {
  if (subtotal < 0 || percent < 0) {
    throw new Error('Invalid subtotal or percent');
  }
  return (subtotal * percent) / 100;
}
