import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateItemCountVelocity(context: TransactionContext, itemCount: number): FraudRuleResult {
  if (!context || itemCount <= 0) {
    throw new Error('Invalid context or itemCount provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (itemCount > 20) {
    triggered = true;
    score = 30;
    reason = `Unusually large quantity of items in order: ${itemCount}`;
  } else {
    reason = 'Item quantity within normal range';
  }

  return {
    ruleId: 'RULE-CART-COUNT',
    ruleName: 'Cart Item Quantity Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateDuplicateCartItems(context: TransactionContext, hasDuplicates: boolean): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided');
  }

  let score = 0;
  let reason = 'Cart items are unique or standard';

  if (hasDuplicates) {
    score = 25;
    reason = 'Cart contains multiple identical high-value units (reseller/carding pattern)';
  }

  return {
    ruleId: 'RULE-CART-DUP',
    ruleName: 'Duplicate Cart Items Rule',
    triggered: hasDuplicates,
    score,
    reason
  };
}

export function evaluateCartValueDiscrepancy(context: TransactionContext, calculatedCartSum: number): FraudRuleResult {
  if (!context || calculatedCartSum < 0) {
    throw new Error('Invalid context or calculatedCartSum provided');
  }

  const diff = Math.abs(context.amount - calculatedCartSum);
  const discrepancy = diff > 0.01;

  let score = 0;
  let reason = 'Cart sum matches transaction amount';

  if (discrepancy) {
    score = 45;
    reason = `Amount discrepancy detected between stated amount (${context.amount}) and cart sum (${calculatedCartSum})`;
  }

  return {
    ruleId: 'RULE-CART-DISC',
    ruleName: 'Cart Value Discrepancy Rule',
    triggered: discrepancy,
    score,
    reason
  };
}
