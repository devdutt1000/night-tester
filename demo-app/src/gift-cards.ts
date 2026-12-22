import { ID, Money } from './types.js';

export interface GiftCard {
  readonly code: string;
  readonly balance: Money;
  readonly active: boolean;
}

export function createGiftCard(code: string, initialBalance: Money): GiftCard {
  if (!code || code.trim().length < 4) {
    throw new Error('Valid gift card code required');
  }
  if (initialBalance.amount <= 0) {
    throw new Error('Initial balance must be positive');
  }
  return {
    code: code.trim().toUpperCase(),
    balance: initialBalance,
    active: true
  };
}

export function redeemGiftCard(card: GiftCard, chargeAmount: Money): { card: GiftCard; appliedAmount: Money } {
  if (!card.active) {
    throw new Error('Gift card is inactive');
  }
  if (card.balance.currency !== chargeAmount.currency) {
    throw new Error('Gift card currency mismatch');
  }

  const applied = Math.min(card.balance.amount, chargeAmount.amount);
  const newBalanceAmount = Math.round((card.balance.amount - applied) * 100) / 100;

  const updatedCard: GiftCard = {
    ...card,
    balance: { ...card.balance, amount: newBalanceAmount },
    active: newBalanceAmount > 0 ? card.active : false
  };

  const appliedMoney: Money = {
    currency: card.balance.currency,
    amount: applied
  };

  return { card: updatedCard, appliedAmount: appliedMoney };
}

export function reloadGiftCard(card: GiftCard, reloadAmount: Money): GiftCard {
  if (reloadAmount.amount <= 0) {
    throw new Error('Reload amount must be positive');
  }
  if (card.balance.currency !== reloadAmount.currency) {
    throw new Error('Currency mismatch for reload');
  }

  const newBalance = Math.round((card.balance.amount + reloadAmount.amount) * 100) / 100;
  return {
    ...card,
    balance: { ...card.balance, amount: newBalance },
    active: true
  };
}

export function validateGiftCardCode(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  return /^[A-Z0-9-]{4,20}$/.test(code.trim());
}
