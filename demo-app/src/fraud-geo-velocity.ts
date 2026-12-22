import { TransactionContext, FraudRuleResult } from './fraud-types.js';

export function evaluateGeoDistance(context: TransactionContext, distanceKm: number): FraudRuleResult {
  if (!context || distanceKm < 0) {
    throw new Error('Invalid context or distanceKm provided');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (distanceKm > 1000) {
    triggered = true;
    score = 45;
    reason = `Extreme distance between IP location and billing address: ${distanceKm} km`;
  } else if (distanceKm > 500) {
    triggered = true;
    score = 25;
    reason = `Moderate distance between IP location and billing address: ${distanceKm} km`;
  } else {
    reason = 'IP location close to billing address';
  }

  return {
    ruleId: 'RULE-GEO-DIST',
    ruleName: 'Geographic Distance Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateImpossibleTravel(context: TransactionContext, hoursSinceLastTx: number, distanceKm: number): FraudRuleResult {
  if (!context || hoursSinceLastTx < 0 || distanceKm < 0) {
    throw new Error('Invalid parameters provided to evaluateImpossibleTravel');
  }

  let triggered = false;
  let score = 0;
  let reason = '';

  if (hoursSinceLastTx > 0) {
    const speedKmH = distanceKm / hoursSinceLastTx;
    if (speedKmH > 900) {
      triggered = true;
      score = 70;
      reason = `Impossible travel detected: ${distanceKm} km in ${hoursSinceLastTx} hours (${speedKmH.toFixed(0)} km/h)`;
    } else {
      reason = 'Travel speed is physically possible';
    }
  } else if (distanceKm > 100) {
    triggered = true;
    score = 60;
    reason = 'Simultaneous transactions in distant locations';
  } else {
    reason = 'Travel parameters normal';
  }

  return {
    ruleId: 'RULE-GEO-IMPOSSIBLE',
    ruleName: 'Impossible Travel Velocity Rule',
    triggered,
    score,
    reason
  };
}

export function evaluateCountryRiskRating(context: TransactionContext, countryCode: string): FraudRuleResult {
  if (!context || !countryCode) {
    throw new Error('Invalid context or countryCode provided');
  }

  const code = countryCode.toUpperCase();
  const highRiskList = ['XX', 'YY', 'ZZ', 'Q1'];
  const isHighRisk = highRiskList.includes(code);

  return {
    ruleId: 'RULE-GEO-COUNTRY',
    ruleName: 'Country Risk Rating Rule',
    triggered: isHighRisk,
    score: isHighRisk ? 40 : 0,
    reason: isHighRisk ? `Country ${code} has high fraud prevalence` : 'Country risk rating is standard'
  };
}
