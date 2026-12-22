import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateHighRiskAliasPattern(context: TransactionContext, fullName: string): FraudRuleResult {
  if (!context || !fullName) {
    throw new Error('Invalid parameters provided');
  }

  const name = fullName.trim().toLowerCase();
  const suspiciousNames = ['test user', 'fraud test', 'john doe', 'asdfghjkl', 'qwerty'];
  const isSuspicious = suspiciousNames.includes(name) || name.length < 3;

  return {
    ruleId: 'RULE-ALIAS-NAME',
    ruleName: 'High Risk Name Pattern Rule',
    triggered: isSuspicious,
    score: isSuspicious ? 35 : 0,
    reason: isSuspicious ? `Customer name "${fullName}" matches test or suspicious pattern` : 'Customer name format is valid'
  };
}

export function evaluateDisposablePhoneNumber(context: TransactionContext, phoneType: string): FraudRuleResult {
  if (!context || !phoneType) {
    throw new Error('Invalid parameters provided');
  }

  const type = phoneType.toUpperCase();
  const isVoipOrBurner = type === 'VOIP' || type === 'BURNER' || type === 'VIRTUAL';

  return {
    ruleId: 'RULE-ALIAS-PHONE',
    ruleName: 'VoIP / Burner Phone Detection Rule',
    triggered: isVoipOrBurner,
    score: isVoipOrBurner ? 30 : 0,
    reason: isVoipOrBurner ? `Phone number classified as ${type}` : 'Phone number is standard mobile/landline'
  };
}

export function evaluateNameEmailMismatch(context: TransactionContext, customerName: string, email: string): FraudRuleResult {
  if (!context || !customerName || !email || !email.includes('@')) {
    throw new Error('Invalid parameters provided');
  }

  const emailUser = email.split('@')[0].toLowerCase();
  const nameParts = customerName.toLowerCase().split(/\s+/);
  const matchFound = nameParts.some(part => part.length > 2 && emailUser.includes(part));

  const triggered = !matchFound;
  let score = 0;
  let reason = 'Email name aligns with customer name';

  if (triggered) {
    score = 25;
    reason = `No correspondence between customer name (${customerName}) and email handle (${emailUser})`;
  }

  return {
    ruleId: 'RULE-ALIAS-MATCH',
    ruleName: 'Name vs Email Correspondence Rule',
    triggered,
    score,
    reason
  };
}
