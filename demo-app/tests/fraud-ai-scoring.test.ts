import { describe, it, expect } from "vitest";
import {
  evaluateMachineLearningModelDrift,
  evaluateEnsembleModelConsensus,
  evaluateFeatureImputationRisk
} from "../src/fraud-ai-scoring.js";
import { TransactionContext } from "../src/fraud-types.js";

describe("fraud-ai-scoring", () => {
  const baseContext: TransactionContext = {
    transactionId: "txn-123",
    userId: "user-456",
    amount: 100,
    currency: "USD",
    ipAddress: "192.168.1.1",
    deviceFingerprint: "device-xyz",
    billingCountry: "US",
    shippingCountry: "US",
    cardBin: "123456",
    timestamp: "2026-03-30T00:00:00Z",
    merchantId: "merchant-789"
  };

  describe("evaluateMachineLearningModelDrift", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateMachineLearningModelDrift(null, 50)).toThrow(
        "Invalid parameters provided"
      );
      // @ts-ignore
      expect(() => evaluateMachineLearningModelDrift(undefined, 50)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("throws an error when modelAnomalyScore is out of bounds (< 0 or > 100)", () => {
      expect(() => evaluateMachineLearningModelDrift(baseContext, -1)).toThrow(
        "Invalid parameters provided"
      );
      expect(() => evaluateMachineLearningModelDrift(baseContext, 101)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("accepts boundary values for modelAnomalyScore (0 and 100)", () => {
      const res0 = evaluateMachineLearningModelDrift(baseContext, 0);
      expect(res0.triggered).toBe(false);

      const res100 = evaluateMachineLearningModelDrift(baseContext, 100);
      expect(res100.triggered).toBe(true);
      expect(res100.score).toBe(50);
    });

    it("returns untriggered result when modelAnomalyScore <= 75", () => {
      const result = evaluateMachineLearningModelDrift(baseContext, 75);
      expect(result).toEqual({
        ruleId: "RULE-AI-ANOMALY",
        ruleName: "ML Model Anomaly Detection Rule",
        triggered: false,
        score: 0,
        reason: "ML model anomaly score normal"
      });
    });

    it("returns triggered result when modelAnomalyScore > 75", () => {
      const result = evaluateMachineLearningModelDrift(baseContext, 76);
      expect(result).toEqual({
        ruleId: "RULE-AI-ANOMALY",
        ruleName: "ML Model Anomaly Detection Rule",
        triggered: true,
        score: 50,
        reason: "Neural fraud model anomaly score high: 76"
      });
    });
  });

  describe("evaluateEnsembleModelConsensus", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateEnsembleModelConsensus(null, 0.8)).toThrow(
        "Invalid parameters provided"
      );
      // @ts-ignore
      expect(() => evaluateEnsembleModelConsensus(undefined, 0.8)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("throws an error when ensembleAgreementRatio is out of bounds (< 0 or > 1)", () => {
      expect(() => evaluateEnsembleModelConsensus(baseContext, -0.01)).toThrow(
        "Invalid parameters provided"
      );
      expect(() => evaluateEnsembleModelConsensus(baseContext, 1.01)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("accepts boundary values for ensembleAgreementRatio (0 and 1)", () => {
      const res0 = evaluateEnsembleModelConsensus(baseContext, 0);
      expect(res0.triggered).toBe(true);

      const res1 = evaluateEnsembleModelConsensus(baseContext, 1);
      expect(res1.triggered).toBe(false);
    });

    it("returns triggered result when ensembleAgreementRatio < 0.5", () => {
      const result = evaluateEnsembleModelConsensus(baseContext, 0.4);
      expect(result).toEqual({
        ruleId: "RULE-AI-CONSENSUS",
        ruleName: "Ensemble Model Consensus Rule",
        triggered: true,
        score: 30,
        reason: "Low ensemble agreement ratio: 40%"
      });
    });

    it("returns untriggered result when ensembleAgreementRatio >= 0.5", () => {
      const result = evaluateEnsembleModelConsensus(baseContext, 0.5);
      expect(result).toEqual({
        ruleId: "RULE-AI-CONSENSUS",
        ruleName: "Ensemble Model Consensus Rule",
        triggered: false,
        score: 0,
        reason: "Ensemble models consensus reached"
      });
    });
  });

  describe("evaluateFeatureImputationRisk", () => {
    it("throws an error when context is missing, null, or undefined", () => {
      // @ts-ignore
      expect(() => evaluateFeatureImputationRisk(null, 2)).toThrow(
        "Invalid parameters provided"
      );
      // @ts-ignore
      expect(() => evaluateFeatureImputationRisk(undefined, 2)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("throws an error when missingFeatureCount is out of bounds (< 0)", () => {
      expect(() => evaluateFeatureImputationRisk(baseContext, -1)).toThrow(
        "Invalid parameters provided"
      );
    });

    it("accepts boundary values for missingFeatureCount (0)", () => {
      const res0 = evaluateFeatureImputationRisk(baseContext, 0);
      expect(res0.triggered).toBe(false);
    });

    it("returns untriggered result when missingFeatureCount <= 4", () => {
      const result = evaluateFeatureImputationRisk(baseContext, 4);
      expect(result).toEqual({
        ruleId: "RULE-AI-IMPUTATION",
        ruleName: "Feature Imputation Risk Rule",
        triggered: false,
        score: 0,
        reason: "Feature completeness normal"
      });
    });

    it("returns triggered result when missingFeatureCount > 4", () => {
      const result = evaluateFeatureImputationRisk(baseContext, 5);
      expect(result).toEqual({
        ruleId: "RULE-AI-IMPUTATION",
        ruleName: "Feature Imputation Risk Rule",
        triggered: true,
        score: 25,
        reason: "High number of imputed/missing feature attributes: 5"
      });
    });
  });
});
