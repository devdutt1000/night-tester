import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateWeekendTransaction(context: TransactionContext, isWeekend: boolean): FraudRuleResult {
  if (!context || typeof isWeekend !== 'boolean') {
    throw new Error('Invalid context or isWeekend provided');
  }

  let score = 0;
  let reason = 'Transaction occurred on a weekday';

  if (isWeekend) {
    score = 10;
    reason = 'Transaction occurred during weekend hours';
  }

  return {
    ruleId: 'RULE-TIME-WEEKEND',
    ruleName: 'Weekend Timing Risk Rule',
    triggered: isWeekend,
    score,
    reason
  };
}

export function evaluateNightHourTransaction(context: TransactionContext, hourOfDay: number): FraudRuleResult {
  if (!context || hourOfDay < 0 || hourOfDay > 23) {
    throw new Error('Invalid context or hourOfDay (must be 0-23)');
  }

  const isNight = hourOfDay >= 1 && hourOfDay <= 5;
  let score = 0;
  let reason = 'Transaction during normal daytime/evening hours';

  if (isNight) {
    score = 25;
    reason = `Transaction occurred during high-risk night hours (${hourOfDay}:00)`;
  }

  return {
    ruleId: 'RULE-TIME-NIGHT',
    ruleName: 'Night Hours Timing Rule',
    triggered: isNight,
    score,
    reason
  };
}

export function evaluateHolidaySeasonRisk(context: TransactionContext, isHolidaySeason: boolean): FraudRuleResult {
  if (!context) {
    throw new Error('Invalid context provided');
  }

  let score = 0;
  let reason = 'Standard season';

  if (isHolidaySeason) {
    score = 5;
    reason = 'Holiday shopping season traffic adjustment';
  }

  return {
    ruleId: 'RULE-TIME-HOLIDAY',
    ruleName: 'Holiday Season Factor Rule',
    triggered: isHolidaySeason,
    score,
    reason
  };
}
