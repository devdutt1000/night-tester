import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateReportGenerationInterval(context: TransactionContext, daysSinceLastReport: number): FraudRuleResult {
  if (!context || daysSinceLastReport < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = daysSinceLastReport > 30;
  let score = 0;
  let reason = 'Fraud analytics report schedule up to date';

  if (triggered) {
    score = 5;
    reason = `Analytics report interval overdue: ${daysSinceLastReport} days since last run`;
  }

  return {
    ruleId: 'RULE-REP-INTERVAL',
    ruleName: 'Fraud Analytics Schedule Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateExportFormatValidity(context: TransactionContext, exportFormat: string): FraudRuleResult {
  if (!context || !exportFormat) {
    throw new Error('Invalid parameters provided');
  }

  const format = exportFormat.toUpperCase();
  const validFormats = ['CSV', 'JSON', 'PDF', 'PARQUET'];
  const isValid = validFormats.includes(format);

  return {
    ruleId: 'RULE-REP-FORMAT',
    ruleName: 'Analytics Export Format Validation Rule',
    triggered: !isValid,
    score: !isValid ? 20 : 0,
    reason: isValid ? `Export format ${format} is supported` : `Unsupported export format: ${format}`
  };
}

export function evaluateAnalyticsPayloadSize(context: TransactionContext, recordCount: number): FraudRuleResult {
  if (!context || recordCount < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = recordCount > 100000;
  let score = 0;
  let reason = 'Analytics payload size within limits';

  if (triggered) {
    score = 10;
    reason = `Large analytics export payload: ${recordCount} records (chunking recommended)`;
  }

  return {
    ruleId: 'RULE-REP-SIZE',
    ruleName: 'Analytics Payload Size Rule',
    triggered,
    score,
    reason
  };
}
