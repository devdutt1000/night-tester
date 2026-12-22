import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateSessionDuration(context: TransactionContext, durationSeconds: number): FraudRuleResult {
  if (!context || durationSeconds < 0) {
    throw new Error('Invalid context or durationSeconds provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (durationSeconds < 10) {
    triggered = true;
    score = 40;
    reason = `Extremely fast checkout session: ${durationSeconds} seconds (bot indicator)`;
  } else if (durationSeconds < 30) {
    triggered = true;
    score = 20;
    reason = `Fast checkout session: ${durationSeconds} seconds`;
  } else {
    reason = 'Session duration normal';
  }

  return {
    ruleId: 'RULE-SESS-DURATION',
    ruleName: 'Checkout Session Duration Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateMouseMovementPresence(context: TransactionContext, hasMouseActivity: boolean): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided');
  }

  let score = 0;
  let reason = 'Natural mouse/pointer movement detected';

  if (!hasMouseActivity) {
    score = 30;
    reason = 'Zero mouse movement or interaction recorded (pure keyboard/scripted checkout)';
  }

  return {
    ruleId: 'RULE-SESS-MOUSE',
    ruleName: 'Mouse Movement Activity Rule',
    triggered: !hasMouseActivity,
    score,
    reason
  };
}

export function evaluatePasteEventCount(context: TransactionContext, pasteCount: number): FraudRuleResult {
  if (!context || pasteCount < 0) {
    throw new Error('Invalid context or pasteCount provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (pasteCount > 3) {
    triggered = true;
    score = 20;
    reason = `Multiple paste events detected (${pasteCount}), possible credential stuffing`;
  } else {
    reason = 'Standard typing behavior';
  }

  return {
    ruleId: 'RULE-SESS-PASTE',
    ruleName: 'Paste Event Frequency Rule',
    triggered,
    score,
    reason
  };
}
