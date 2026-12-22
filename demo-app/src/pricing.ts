import { Cart, Money } from './types.js';

export function calculateCartSubtotal(cart: Cart): Money {
  if (!cart || !cart.items) {
    throw new Error('Invalid cart');
  }

  let totalAmount = 0;
  let currency = 'USD';

  for (const item of cart.items) {
    currency = item.product.price.currency;
    totalAmount += item.product.price.amount * item.quantity;
  }

  return {
    currency,
    amount: Math.round(totalAmount * 100) / 100
  };
}

export function calculateItemUnitPrice(basePrice: Money, tierMultiplier: number): Money {
  if (tierMultiplier <= 0) {
    throw new Error('Tier multiplier must be positive');
  }
  return {
    currency: basePrice.currency,
    amount: Math.round(basePrice.amount * tierMultiplier * 100) / 100
  };
}

export function applyVolumePricing(basePrice: Money, quantity: number): Money {
  if (quantity < 1) {
    throw new Error('Quantity must be at least 1');
  }

  let discountMultiplier = 1.0;
  if (quantity >= 50) {
    discountMultiplier = 0.8;
  } else if (quantity >= 20) {
    discountMultiplier = 0.85;
  } else if (quantity >= 10) {
    discountMultiplier = 0.9;
  }

  return {
    currency: basePrice.currency,
    amount: Math.round(basePrice.amount * discountMultiplier * 100) / 100
  };
}

export function convertCurrency(amount: Money, targetCurrency: string, exchangeRate: number): Money {
  if (exchangeRate <= 0) {
    throw new Error('Exchange rate must be positive');
  }
  if (!targetCurrency) {
    throw new Error('Target currency required');
  }

  return {
    currency: targetCurrency.toUpperCase(),
    amount: Math.round(amount.amount * exchangeRate * 100) / 100
  };
}
