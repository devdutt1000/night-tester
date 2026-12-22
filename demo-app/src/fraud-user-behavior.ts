import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateEmailDomainRisk(context: TransactionContext, email: string): FraudRuleResult {
  if (!context || !email || !email.includes('@')) {
    throw new Error('Invalid context or email provided to evaluateEmailDomainRisk');
  }

  const domain = email.split('@')[1].toLowerCase();
  const disposableDomains = ['tempmail.com', 'throwaway.com', 'fakemail.net', 'disposable.xyz'];
  const isDisposable = disposableDomains.includes(domain);

  let score = 0;
  let reason = 'Email domain is standard';

  if (isDisposable) {
    score = 55;
    reason = `Email domain ${domain} is a known disposable/temporary provider`;
  } else if (domain.endsWith('.xyz') || domain.endsWith('.top')) {
    score = 20;
    reason = `Email domain uses a high-risk TLD: ${domain}`;
  }

  return {
    ruleId: 'RULE-USER-EMAIL',
    ruleName: 'Email Domain Risk Rule',
    triggered: isDisposable || score > 0,
    score,
    reason
  };
}

export function evaluateAccountAge(context: TransactionContext, accountAgeDays: number): FraudRuleResult {
  if (!context || accountAgeDays < 0) {
    throw new Error('Invalid context or accountAgeDays provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (accountAgeDays === 0) {
    triggered = true;
    score = 30;
    reason = 'Account created today (brand new user)';
  } else if (accountAgeDays < 7) {
    triggered = true;
    score = 20;
    reason = `Account is relatively new (${accountAgeDays} days old)`;
  } else {
    reason = 'Account age is established';
  }

  return {
    ruleId: 'RULE-USER-AGE',
    ruleName: 'Account Age Risk Rule',
    triggered,
    score,
    reason
  };
}

export function evaluatePasswordResetVelocity(context: TransactionContext, recentResets: number): FraudRuleResult {
  if (!context || recentResets < 0) {
    throw new Error('Invalid context or recentResets provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (recentResets > 2) {
    triggered = true;
    score = 35;
    reason = `Multiple password resets recently: ${recentResets}`;
  } else {
    reason = 'Password reset activity normal';
  }

  return {
    ruleId: 'RULE-USER-PW-RESET',
    ruleName: 'Password Reset Velocity Rule',
    triggered,
    score,
    reason
  };
}
