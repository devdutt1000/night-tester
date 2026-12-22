import { Money } from './types.js';

export function roundMoney(money: Money, strategy: 'round' | 'floor' | 'ceil'): Money {
  if (!money || typeof money.amount !== 'number') {
    throw new Error('Invalid money object');
  }

  let amount = money.amount;
  switch (strategy) {
    case 'round':
      amount = Math.round(amount * 100) / 100;
      break;
    case 'floor':
      amount = Math.floor(amount * 100) / 100;
      break;
    case 'ceil':
      amount = Math.ceil(amount * 100) / 100;
      break;
    default:
      throw new Error(`Unknown rounding strategy: ${strategy}`);
  }

  return {
    currency: money.currency,
    amount
  };
}

export function splitMoney(money: Money, parts: number): ReadonlyArray<Money> {
  if (parts <= 0 || !Number.isInteger(parts)) {
    throw new Error('Parts must be a positive integer');
  }
  const baseShare = Math.floor((money.amount / parts) * 100) / 100;
  const results: Money[] = [];
  let allocated = 0;

  for (let i = 0; i < parts - 1; i++) {
    results.push({ currency: money.currency, amount: baseShare });
    allocated += baseShare;
  }

  const finalShare = Math.round((money.amount - allocated) * 100) / 100;
  results.push({ currency: money.currency, amount: finalShare });

  return results;
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error('Cannot add money with different currencies');
  }
  return {
    currency: a.currency,
    amount: Math.round((a.amount + b.amount) * 100) / 100
  };
}

export function subtractMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error('Cannot subtract money with different currencies');
  }
  const result = a.amount - b.amount;
  if (result < 0) {
    throw new Error('Resulting money amount cannot be negative');
  }
  return {
    currency: a.currency,
    amount: Math.round(result * 100) / 100
  };
}
