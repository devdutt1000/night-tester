import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateEmergencyKillswitch(context: TransactionContext, isGlobalKillswitchActive: boolean): FraudRuleResult {
  if (!context || typeof isGlobalKillswitchActive !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'System operating normally';

  if (isGlobalKillswitchActive) {
    score = 100;
    reason = 'Global emergency fraud killswitch activated (manual override block all)';
  }

  return {
    ruleId: 'RULE-OPS-KILLSWITCH',
    ruleName: 'Emergency Killswitch Rule',
    triggered: isGlobalKillswitchActive,
    score,
    reason
  };
}

export function evaluateMaintenanceWindowMode(context: TransactionContext, isMaintenanceMode: boolean): FraudRuleResult {
  if (!context || typeof isMaintenanceMode !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Live traffic mode';

  if (isMaintenanceMode) {
    score = 0;
    reason = 'System in scheduled maintenance mode (bypass strict blocks)';
  }

  return {
    ruleId: 'RULE-OPS-MAINTENANCE',
    ruleName: 'Maintenance Window Mode Rule',
    triggered: isMaintenanceMode,
    score,
    reason
  };
}

export function evaluateDryRunLoggingMode(context: TransactionContext, isDryRun: boolean): FraudRuleResult {
  if (!context || typeof isDryRun !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Active enforcement mode';

  if (isDryRun) {
    score = 0;
    reason = 'Dry-run shadow scoring mode active (actions logged but not enforced)';
  }

  return {
    ruleId: 'RULE-OPS-DRYRUN',
    ruleName: 'Dry Run Mode Rule',
    triggered: isDryRun,
    score,
    reason
  };
}
