import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluatePartitionBalanceRatio(context: TransactionContext, largestPartitionShare: number): FraudRuleResult {
  if (!context || largestPartitionShare < 0 || largestPartitionShare > 1) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = largestPartitionShare > 0.8;
  let score = 0;
  let reason = 'Partition distribution balanced';

  if (triggered) {
    score = 20;
    reason = `Skewed evaluation load across partitions: ${(largestPartitionShare * 100).toFixed(0)}% in single node`;
  }

  return {
    ruleId: 'RULE-DIST-PARTITION',
    ruleName: 'Partition Distribution Balance Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateDistributedHeartbeatTimeout(context: TransactionContext, lastHeartbeatSeconds: number): FraudRuleResult {
  if (!context || lastHeartbeatSeconds < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = lastHeartbeatSeconds > 30;
  let score = 0;
  let reason = 'Distributed nodes healthy';

  if (triggered) {
    score = 45;
    reason = `Worker node heartbeat delayed: ${lastHeartbeatSeconds} seconds`;
  }

  return {
    ruleId: 'RULE-DIST-HEARTBEAT',
    ruleName: 'Distributed Node Heartbeat Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateReplicationLagThreshold(context: TransactionContext, replicationLagMs: number): FraudRuleResult {
  if (!context || replicationLagMs < 0) {
    throw new Error('Invalid parameters provided');
  }

  const triggered = replicationLagMs > 1000;
  let score = 0;
  let reason = 'Replication lag within tolerance';

  if (triggered) {
    score = 30;
    reason = `Rule state replication lag high: ${replicationLagMs} ms`;
  }

  return {
    ruleId: 'RULE-DIST-REPL',
    ruleName: 'State Replication Lag Rule',
    triggered,
    score,
    reason
  };
}
