// ============================================================
// src/lib/intelligence/services/multi-model-consensus.ts
// Advanced Capability 2: Multi-Model Frontier Consensus Arena
// Evaluates Gemini, Groq, and OpenAI in parallel, calculating
// consensus confidence, diagnostic concordance, and divergence points.
// Pure TypeScript — zero external dependencies.
// ============================================================

import { RawReasoningOutput } from '../../../domain/nexus-assessment';
import { ReasoningInput, AutonomousClinicalProvider } from '../reasoning-provider';
import { GeminiClinicalProvider, GroqClinicalProvider, OpenAiClinicalProvider } from './live-ai-providers';
import { loadAiEngineSettings } from './ai-engine-config';

export interface ModelInferenceResult {
  providerId: 'gemini' | 'groq' | 'openai' | 'deterministic';
  providerName: string;
  latencyMs: number;
  output: RawReasoningOutput | null;
  error?: string;
}

export interface DiagnosticDivergencePoint {
  condition: string;
  advocatingModels: string[];
  omittingModels: string[];
  clinicalSignificance: string;
}

export interface MultiModelConsensusReport {
  evaluatedAt: string;
  caseId: string;
  modelsEvaluated: ModelInferenceResult[];
  consensusStatus: 'HIGH_CONSENSUS' | 'MODERATE_CONCORDANCE' | 'DIAGNOSTIC_DIVERGENCE';
  primaryDiagnosisConsensusRate: number; // percentage (e.g. 100% or 66%)
  consensusPrimaryDiagnosis: string;
  consolidatedDifferential: Array<{
    condition: string;
    status: 'Supported' | 'Uncertain' | 'Contradicted';
    concordanceCount: number;
    supportingModels: string[];
    compositeRationale: string;
  }>;
  divergencePoints: DiagnosticDivergencePoint[];
  executiveSummary: string;
}

export class MultiModelConsensusEngine {
  /**
   * Runs multi-model inference across all configured live providers in parallel.
   */
  public static async evaluateConsensus(input: ReasoningInput): Promise<MultiModelConsensusReport> {
    const settings = loadAiEngineSettings();
    const evaluatedAt = new Date().toISOString();
    const modelPromises: Promise<ModelInferenceResult>[] = [];

    // 1. Google Gemini
    if (settings.geminiApiKey?.trim()) {
      const gemini = new GeminiClinicalProvider();
      const start = Date.now();
      modelPromises.push(
        gemini
          .generateAssessment(input)
          .then((res) => ({
            providerId: 'gemini' as const,
            providerName: gemini.name,
            latencyMs: Date.now() - start,
            output: res,
          }))
          .catch((err) => ({
            providerId: 'gemini' as const,
            providerName: gemini.name,
            latencyMs: Date.now() - start,
            output: null,
            error: err.message,
          }))
      );
    }

    // 2. Groq Cloud (Llama-3.3-70B)
    if (settings.groqApiKey?.trim()) {
      const groq = new GroqClinicalProvider();
      const start = Date.now();
      modelPromises.push(
        groq
          .generateAssessment(input)
          .then((res) => ({
            providerId: 'groq' as const,
            providerName: groq.name,
            latencyMs: Date.now() - start,
            output: res,
          }))
          .catch((err) => ({
            providerId: 'groq' as const,
            providerName: groq.name,
            latencyMs: Date.now() - start,
            output: null,
            error: err.message,
          }))
      );
    }

    // 3. OpenAI (GPT-4o / GPT-4o-mini)
    if (settings.openaiApiKey?.trim()) {
      const openai = new OpenAiClinicalProvider();
      const start = Date.now();
      modelPromises.push(
        openai
          .generateAssessment(input)
          .then((res) => ({
            providerId: 'openai' as const,
            providerName: openai.name,
            latencyMs: Date.now() - start,
            output: res,
          }))
          .catch((err) => ({
            providerId: 'openai' as const,
            providerName: openai.name,
            latencyMs: Date.now() - start,
            output: null,
            error: err.message,
          }))
      );
    }

    // 4. Autonomous Deterministic Engine (Always active as anchor)
    const autonomous = new AutonomousClinicalProvider();
    const autoStart = Date.now();
    modelPromises.push(
      autonomous
        .generateAssessment(input)
        .then((res) => ({
          providerId: 'deterministic' as const,
          providerName: autonomous.name,
          latencyMs: Date.now() - autoStart,
          output: res,
        }))
        .catch((err) => ({
          providerId: 'deterministic' as const,
          providerName: autonomous.name,
          latencyMs: Date.now() - autoStart,
          output: null,
          error: err.message,
        }))
    );

    // Wait for all models in parallel
    const results = await Promise.all(modelPromises);
    const validResults = results.filter((r) => r.output && r.output.hypotheses.length > 0);

    // If zero live models succeeded, fallback to deterministic alone
    if (validResults.length === 0) {
      throw new Error('All reasoning models failed to generate valid clinical hypotheses.');
    }

    // Compute Consensus on Primary Diagnosis (Hypothesis 0)
    const primaryDiagnoses = validResults.map((r) => r.output!.hypotheses[0].label);
    const primaryCounts: Record<string, number> = {};
    for (const dx of primaryDiagnoses) {
      const norm = dx.toLowerCase().trim();
      primaryCounts[norm] = (primaryCounts[norm] || 0) + 1;
    }

    let topPrimary = primaryDiagnoses[0];
    let maxCount = 0;
    for (const [dx, count] of Object.entries(primaryCounts)) {
      if (count > maxCount) {
        maxCount = count;
        topPrimary = validResults.find((r) => r.output!.hypotheses[0].label.toLowerCase().trim() === dx)?.output!.hypotheses[0].label || dx;
      }
    }

    const consensusRate = Math.round((maxCount / validResults.length) * 100);
    const consensusStatus: MultiModelConsensusReport['consensusStatus'] =
      consensusRate >= 80 ? 'HIGH_CONSENSUS' : consensusRate >= 50 ? 'MODERATE_CONCORDANCE' : 'DIAGNOSTIC_DIVERGENCE';

    // Consolidate complete differential across all models
    const differentialMap = new Map<string, {
      status: 'Supported' | 'Uncertain' | 'Contradicted';
      supportingModels: string[];
      rationales: string[];
    }>();

    for (const r of validResults) {
      for (const h of r.output!.hypotheses) {
        const key = h.label.toLowerCase().trim();
        const existing = differentialMap.get(key);
        if (existing) {
          existing.supportingModels.push(r.providerName);
          existing.rationales.push(h.rationale);
          if (h.status === 'Supported') existing.status = 'Supported';
        } else {
          differentialMap.set(key, {
            status: (h.status as any) || 'Uncertain',
            supportingModels: [r.providerName],
            rationales: [h.rationale],
          });
        }
      }
    }

    const consolidatedDifferential = Array.from(differentialMap.entries())
      .map(([condition, data]) => ({
        condition: condition.charAt(0).toUpperCase() + condition.slice(1),
        status: data.status,
        concordanceCount: data.supportingModels.length,
        supportingModels: data.supportingModels,
        compositeRationale: data.rationales[0],
      }))
      .sort((a, b) => b.concordanceCount - a.concordanceCount);

    // Identify Diagnostic Divergence Points (conditions flagged by only 1 model)
    const divergencePoints: DiagnosticDivergencePoint[] = [];
    if (validResults.length > 1) {
      for (const diff of consolidatedDifferential) {
        if (diff.concordanceCount === 1 && validResults.length >= 2) {
          const omitted = validResults
            .map((r) => r.providerName)
            .filter((name) => !diff.supportingModels.includes(name));

          divergencePoints.push({
            condition: diff.condition,
            advocatingModels: diff.supportingModels,
            omittingModels: omitted,
            clinicalSignificance: `Flagged selectively by ${diff.supportingModels.join(', ')}. Requires human clinician adjudication to avoid omission.`,
          });
        }
      }
    }

    const executiveSummary =
      `MULTI-MODEL CONSENSUS EVALUATION (${validResults.length} Models Queried):\n` +
      `- Consensus Status: ${consensusStatus} (${consensusRate}% agreement on primary hypothesis).\n` +
      `- Consensus Leading Impression: "${topPrimary}".\n` +
      `- Total Consolidated Differential Candidates: ${consolidatedDifferential.length}.\n` +
      (divergencePoints.length > 0
        ? `- Diagnostic Divergence: ${divergencePoints.length} atypical condition(s) detected with single-model advocacy.`
        : `- Zero diagnostic divergence; all frontier models in tight clinical alignment.`);

    return {
      evaluatedAt,
      caseId: input.caseId,
      modelsEvaluated: results,
      consensusStatus,
      primaryDiagnosisConsensusRate: consensusRate,
      consensusPrimaryDiagnosis: topPrimary,
      consolidatedDifferential,
      divergencePoints,
      executiveSummary,
    };
  }
}
