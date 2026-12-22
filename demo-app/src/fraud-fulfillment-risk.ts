import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateShippingSpeedRisk(context: TransactionContext, shippingMethod: string): FraudRuleResult {
  if (!context || !shippingMethod) {
    throw new Error('Invalid context or shippingMethod provided');
  }

  const method = shippingMethod.toUpperCase();
  let score = 0;
  let triggered = false;
  let reason = 'Standard shipping speed';

  if (method.includes('OVERNIGHT') || method.includes('SAME_DAY') || method.includes('EXPRESS_FAST')) {
    triggered = true;
    score = 25;
    reason = `Accelerated shipping method selected: ${shippingMethod} (common in fraud)`;
  } else {
    reason = 'Standard or economy shipping selected';
  }

  return {
    ruleId: 'RULE-FULF-SPEED',
    ruleName: 'Shipping Speed Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateDigitalItemRisk(context: TransactionContext, isDigitalOrder: boolean, amount: number): FraudRuleResult {
  if (!context || typeof isDigitalOrder !== 'boolean') {
    throw new Error('Invalid parameters provided to evaluateDigitalItemRisk');
  }

  let triggered = false;
  let score = 0;
  let reason = 'Physical goods order';

  if (isDigitalOrder) {
    if (amount > 500) {
      triggered = true;
      score = 45;
      reason = 'High-value digital goods/services order (high fraud risk)';
    } else {
      triggered = true;
      score = 20;
      reason = 'Digital goods order';
    }
  }

  return {
    ruleId: 'RULE-FULF-DIGITAL',
    ruleName: 'Digital Item Delivery Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateAddressTypeRisk(context: TransactionContext, isPoboxOrFreightForwarder: boolean): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided to evaluateAddressTypeRisk');
  }

  let score = 0;
  let reason = 'Standard residential or commercial shipping address';

  if (isPoboxOrFreightForwarder) {
    score = 30;
    reason = 'Shipping address identified as PO Box or Freight Forwarder';
  }

  return {
    ruleId: 'RULE-FULF-ADDRESS-TYPE',
    ruleName: 'Freight Forwarder / PO Box Rule',
    triggered: isPoboxOrFreightForwarder,
    score,
    reason
  };
}
