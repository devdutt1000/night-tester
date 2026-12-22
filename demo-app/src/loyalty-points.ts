import { ID, Money } from './types.js';

export interface LoyaltyAccount {
  readonly userId: ID;
  readonly points: number;
  readonly tier: 'bronze' | 'silver' | 'gold' | 'platinum';
}

export function createLoyaltyAccount(userId: ID): LoyaltyAccount {
  if (!userId) {
    throw new Error('User ID required');
  }
  return {
    userId,
    points: 0,
    tier: 'bronze'
  };
}

export function earnPoints(account: LoyaltyAccount, purchaseAmount: Money): LoyaltyAccount {
  if (purchaseAmount.amount < 0) {
    throw new Error('Purchase amount cannot be negative');
  }
  // 10 points per currency unit spent
  const earned = Math.floor(purchaseAmount.amount * 10);
  const newPoints = account.points + earned;

  let newTier: LoyaltyAccount['tier'] = account.tier;
  if (newPoints >= 10000) newTier = 'platinum';
  else if (newPoints >= 5000) newTier = 'gold';
  else if (newPoints >= 2000) newTier = 'silver';

  return {
    ...account,
    points: newPoints,
    tier: newTier
  };
}

export function redeemPoints(account: LoyaltyAccount, pointsToRedeem: number): LoyaltyAccount {
  if (pointsToRedeem <= 0) {
    throw new Error('Points to redeem must be positive');
  }
  if (account.points < pointsToRedeem) {
    throw new Error('Insufficient loyalty points');
  }
  return {
    ...account,
    points: account.points - pointsToRedeem
  };
}

export function calculatePointsValue(points: number): Money {
  if (points < 0) {
    throw new Error('Points cannot be negative');
  }
  // 100 points = $1.00
  const usdAmount = points / 100;
  return {
    currency: 'USD',
    amount: Math.round(usdAmount * 100) / 100
  };
}
