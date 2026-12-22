import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateGiftCardLoadAmount(context: TransactionContext, loadAmount: number): FraudRuleResult {
  if (!context || loadAmount < 0) {
    throw new Error('Invalid parameters provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (loadAmount >= 500) {
    triggered = true;
    score = 45;
    reason = `Large gift card purchase/load amount: ${loadAmount}`;
  } else {
    reason = 'Gift card load amount normal';
  }

  return {
    ruleId: 'RULE-GC-AMOUNT',
    ruleName: 'Gift Card Load Amount Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateGiftCardDestinationMatch(context: TransactionContext, recipientEmail: string): FraudRuleResult {
  if (!context || !recipientEmail) {
    throw new Error('Invalid parameters provided');
  }

  const isDifferent = !recipientEmail.includes(context.userId);
  let score = 0;
  let reason = 'Gift card recipient matches user account';

  if (isDifferent) {
    score = 20;
    reason = 'Gift card being sent to a third-party recipient email';
  }

  return {
    ruleId: 'RULE-GC-RECIPIENT',
    ruleName: 'Gift Card Third-Party Recipient Rule',
    triggered: isDifferent,
    score,
    reason
  };
}

export function evaluateBulkGiftCardOrder(context: TransactionContext, cardQuantity: number): FraudRuleResult {
  if (!context || cardQuantity <= 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = cardQuantity > 5;
  let score = 0;
  let reason = 'Gift card quantity normal';

  if (triggered) {
    score = 50;
    reason = `Bulk gift card purchase order: ${cardQuantity} cards`;
  }

  return {
    ruleId: 'RULE-GC-BULK',
    ruleName: 'Bulk Gift Card Order Rule',
    triggered,
    score,
    reason
  };
}
