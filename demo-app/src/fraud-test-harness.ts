import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateTestHarnessAssertion(context: TransactionContext, isTestMode: boolean): FraudRuleResult {
  if (!context || typeof isTestMode !== 'boolean') {
    throw new Error('Invalid parameters provided');
  }

  let score = 0;
  let reason = 'Production test harness mode inactive';

  if (isTestMode) {
    score = 0;
    reason = 'Execution flagged for integration test harness validation';
  }

  return {
    ruleId: 'RULE-TEST-HARNESS',
    ruleName: 'Test Harness Assertion Rule',
    triggered: isTestMode,
    score,
    reason
  };
}

export function evaluateMockGatewayResponse(context: TransactionContext, mockStatusCode: number): FraudRuleResult {
  if (!context || mockStatusCode < 100 || mockStatusCode > 599) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = mockStatusCode >= 400;
  let score = 0;
  let reason = 'Mock gateway response successful';

  if (triggered) {
    score = 50;
    reason = `Simulated gateway error status code: ${mockStatusCode}`;
  }

  return {
    ruleId: 'RULE-TEST-GATEWAY',
    ruleName: 'Mock Gateway Response Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateSimulationWatermark(context: TransactionContext, watermarkTag: string): FraudRuleResult {
  if (!context || !watermarkTag) {
    throw new Error('Invalid parameters provided');
  }

  const tag = watermarkTag.trim().toUpperCase();
  const isSimulation = tag === 'SIMULATION' || tag === 'SANDBOX';

  return {
    ruleId: 'RULE-TEST-WATERMARK',
    ruleName: 'Simulation Watermark Rule',
    triggered: isSimulation,
    score: 0,
    reason: isSimulation ? 'Transaction explicitly watermarked as simulation/sandbox run' : 'Standard production watermark'
  };
}
