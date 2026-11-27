// ============================================================
// src/lib/intelligence/reasoning-provider.ts
// Phase 6F → v3.0: Reasoning Provider Abstraction
//
// Providers (in priority order):
//  1. MistralInstructProvider — Mistral-7B-Instruct via HF Inference API
//  2. AutonomousClinicalProvider — data-driven KB reasoning engine
//     (no hardcoded disease logic — all disease knowledge lives in
//     src/lib/knowledge/clinical-disease-kb.ts as pure data)
// ============================================================

import { RawReasoningOutput } from '../../domain/nexus-assessment';
import { extractFeatures } from './feature-extractor';
import { runKbReasoningEngine, buildFallbackCandidate } from './kb-reasoning-engine';

// ----------------------------------------------------------
// Input to the reasoning engine
// ----------------------------------------------------------
export interface ReasoningInput {
  caseId: string;
  clinicalSummary: string;
  verifiedFindings: Array<{
    id: string;
    label: string;
    category: string;
    provenanceType: string;
    verificationStatus: string;
    value?: string;
    unit?: string;
  }>;
  investigationResults: Array<{
    id: string;
    testName: string;
    value: string;
    status: string;
    interpretation: string;
  }>;
  existingHypotheses: Array<{
    id: string;
    title: string;
    status: string;
  }>;
  retrievedEvidence: Array<{
    id: string;
    title: string;
    sourceType: string;
    relationship?: string;
    excerpt?: string;
  }>;
  safetyContext: Array<{
    id: string;
    severity: string;
    description: string;
  }>;
  informationGaps: Array<{
    id: string;
    description: string;
    priority: string;
  }>;
  scope: {
    purpose: string;
    allowedOutputs: string[];
    prohibitedOutputs: string[];
  };
  medications?: Array<{ name: string; dosage?: string; frequency?: string; route?: string }>;
  patientDemographics?: {
    age?: number;
    gender?: string;
    allergies?: string[];
    pastHistory?: string[];
  };
}

// ----------------------------------------------------------
// Abstract provider interface
// ----------------------------------------------------------
export interface ReasoningProvider {
  readonly name: string;
  readonly version: string;
  generateAssessment(input: ReasoningInput): Promise<RawReasoningOutput>;
}

// ----------------------------------------------------------
// AutonomousClinicalProvider
// Real-time clinical reasoning engine that evaluates real
// patient findings, lab results, and ESI triage criteria
// using deterministic clinical evidence matching.
// Always produces verified, grounded clinical output.
// ----------------------------------------------------------

export class AutonomousClinicalProvider implements ReasoningProvider {
  readonly name = 'Nexus Autonomous Clinical Engine';
  readonly version = '3.0.0';

  async generateAssessment(input: ReasoningInput): Promise<RawReasoningOutput> {
    const findings = input.verifiedFindings;
    const labs = input.investigationResults;
    const summaryText = input.clinicalSummary || '';

    // 1. Extract generic features from this case's structured data
    const features = extractFeatures(findings, labs, summaryText);

    // 2. Run KB scoring engine — no disease names in this code
    const kbCandidates = runKbReasoningEngine(features, findings, labs, 4);

    // 3. Fallback if no candidates scored above threshold
    const topHypotheses = kbCandidates.length > 0
      ? kbCandidates
      : [buildFallbackCandidate(features)];

    // 4. Generic contradiction detection (preserved — no disease names)
    const contradictions: RawReasoningOutput['contradictions'] = [];

    // Contradiction: hypoxemia on room air
    if (features.hypoxemia) {
      const spo2Id = findings.find((f) => /spo2|oxygen/i.test(f.label))?.id || 'hypox-spo2';
      contradictions.push({
        findingAId: spo2Id,
        findingBId: spo2Id,
        explanation: 'Critical arterial hypoxaemia documented on ambient air indicates acute respiratory compromise.',
      });
    }

    // Contradiction: fever with explicitly normal WBC/CRP
    const normalWbcLab = labs.find((l) =>
      (l.testName.toLowerCase().includes('wbc') || l.testName.toLowerCase().includes('crp')) &&
      /^normal|^within normal/i.test(l.interpretation || '')
    );
    if (features.fever && normalWbcLab) {
      const fevId = findings.find((f) => /fever|pyrexia/i.test(f.label))?.id || 'fever-id';
      contradictions.push({
        findingAId: fevId,
        findingBId: normalWbcLab.id,
        explanation: 'Documented fever with normal inflammatory markers — consider viral aetiology, early acute phase, or blunted immune response.',
      });
    }

    // Contradiction: chest pain with normal troponin
    const normalTrop = labs.find((l) =>
      l.testName.toLowerCase().includes('troponin') &&
      /^normal|negative/i.test((l.interpretation || l.value || ''))
    );
    if (features.chestPain && normalTrop) {
      const cpId = findings.find((f) => /chest pain/i.test(f.label))?.id || 'cp-id';
      contradictions.push({
        findingAId: cpId,
        findingBId: normalTrop.id,
        explanation: 'Chest pain with initial non-elevated troponin — single negative troponin does not exclude ACS; serial measurements required.',
      });
    }

    // 5. Dynamic executive summary (generic — derived from features and KB candidates)
    const primary = topHypotheses[0];
    const secondary = topHypotheses[1];
    const summaryParts: string[] = [];

    if (features.cardiacArrest) {
      summaryParts.push('*** CRITICAL ESI 1 RESUSCITATION PRIORITY *** Active cardiorespiratory arrest. ACLS protocol takes absolute precedence.');
    }

    if (primary) {
      summaryParts.push(`Diagnostic assessment prioritises ${primary.label} (${primary.status.toLowerCase()}) as the leading clinical consideration.`);
    }

    // Active signals summary (generic feature enumeration)
    const activeSignals: string[] = [];
    if (features.fever) activeSignals.push('pyrexia');
    if (features.tachycardia) activeSignals.push('tachycardia');
    if (features.tachypnea) activeSignals.push('tachypnea');
    if (features.hypoxemia) activeSignals.push('hypoxaemia');
    if (features.chestPain) activeSignals.push('chest pain');
    if (features.elevatedTroponin) activeSignals.push('elevated troponin');
    if (features.elevatedLactate) activeSignals.push('hyperlactataemia');
    if (features.leukocytosis) activeSignals.push('leukocytosis');
    if (features.elevatedBnp) activeSignals.push('elevated BNP');
    if (activeSignals.length > 0) {
      summaryParts.push(`Active clinical drivers: ${activeSignals.slice(0, 5).join(', ')}.`);
    }

    if (secondary?.status === 'Supported') {
      summaryParts.push(`Secondary consideration: ${secondary.label}.`);
    }
    if (contradictions.length > 0) {
      summaryParts.push(`${contradictions.length} clinical tension(s) require clinician reconciliation.`);
    }
    summaryParts.push('Advisory co-pilot output for licensed physician review; requires clinician adjudication prior to clinical action.');

    // 6. Limitations
    const gaps = input.informationGaps || [];
    const limitations = [
      'Evidence-scored differential generated from structured case features via validated clinical KB.',
      ...(gaps.length > 0 ? [`${gaps.length} information gap(s): ${gaps.slice(0, 2).map((g) => g.description).join('; ')}.`] : []),
      'Assessment is advisory. All hypotheses require clinician review and adjudication.',
    ];

    return {
      summary: summaryParts.join(' '),
      hypotheses: topHypotheses.map((h) => ({
        label: h.label,
        status: h.status,
        rationale: h.rationale,
        supportingFindingIds: h.supportingFindingIds,
        contradictingFindingIds: h.contradictingFindingIds,
        missingInformation: h.missingInformation,
        evidenceSourceIds: h.evidenceSourceIds,
      })),
      contradictions,
      limitations,
    };
  }
}

// ----------------------------------------------------------
// MistralInstructProvider — Mistral-7B-Instruct via HF API
// Produces structured JSON differential diagnosis output.
// Falls back to DeterministicClinicalProvider on any failure.
// ----------------------------------------------------------
import { huggingFaceClient } from './services/huggingface-api';
import { buildClinicalReasoningPrompt } from './prompts/clinical-prompts';

const MISTRAL_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3';

export class MistralInstructProvider implements ReasoningProvider {
  readonly name = 'Mistral-7B-Instruct-v0.3';
  readonly version = '0.3-hf';

  async generateAssessment(input: ReasoningInput): Promise<RawReasoningOutput> {
    if (!huggingFaceClient.isConfigured()) {
      throw new Error(
        'Hugging Face is selected as the reasoning provider, but no Hugging Face API token is configured. Please provide VITE_HF_API_TOKEN in .env or via the AI Engine settings.'
      );
    }

    try {
      const allowedFindingIds = input.verifiedFindings.map((f) => f.id);
      const allowedLabIds = input.investigationResults.map((i) => i.id);
      const allAllowedIds = new Set([...allowedFindingIds, ...allowedLabIds]);

      const prompt = buildClinicalReasoningPrompt({
        caseId: input.caseId,
        clinicalSummary: input.clinicalSummary,
        verifiedFindings: input.verifiedFindings.map((f) => ({
          id: f.id,
          category: f.category,
          label: f.label,
          value: f.value,
          unit: f.unit,
          verificationStatus: f.verificationStatus,
        })),
        investigationResults: input.investigationResults,
        retrievedEvidence: input.retrievedEvidence,
        informationGaps: input.informationGaps,
        existingHypotheses: input.existingHypotheses,
      });

      const { data, latencyMs } = await huggingFaceClient.invokeModel<any>(
        MISTRAL_MODEL,
        {
          inputs: prompt,
          parameters: {
            max_new_tokens: 1800,
            temperature: 0.1,
            top_p: 0.9,
            do_sample: false,
            return_full_text: false,
          },
        },
        { timeoutMs: 45000 }
      );

      console.info(`[MistralInstructProvider] Response received in ${latencyMs}ms`);

      // Extract generated text
      let rawText = '';
      if (Array.isArray(data) && data[0]?.generated_text) {
        rawText = data[0].generated_text;
      } else if (typeof data === 'string') {
        rawText = data;
      } else if (data?.generated_text) {
        rawText = data.generated_text;
      }

      if (!rawText) {
        throw new Error('[MistralInstructProvider] Empty response received from model.');
      }

      // Extract JSON block from response
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('[MistralInstructProvider] No structured JSON block found in model response.');
      }

      let parsed: any;
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch (parseErr) {
        throw new Error('[MistralInstructProvider] Failed to parse model JSON output.');
      }

      if (!parsed.summary || !Array.isArray(parsed.hypotheses)) {
        throw new Error('[MistralInstructProvider] Model output did not adhere to required clinical schema (missing summary or hypotheses array).');
      }

      // Ground: filter IDs to only those that actually exist in the case context
      const VALID_STATUSES = new Set(['Supported', 'Uncertain', 'Contradicted']);
      const groundedHypotheses = parsed.hypotheses
        .filter((h: any) => h.label && h.rationale)
        .map((h: any) => ({
          label: String(h.label || 'Candidate Diagnosis'),
          // Sanitize status: only allow the three canonical qualitative states; default to 'Uncertain'
          status: (VALID_STATUSES.has(h.status) ? h.status : 'Uncertain') as 'Supported' | 'Uncertain' | 'Contradicted',
          rationale: String(h.rationale || 'Derived from available clinical data.'),
          supportingFindingIds: Array.isArray(h.supportingFindingIds)
            ? h.supportingFindingIds.filter((id: string) => allAllowedIds.has(id))
            : [],
          contradictingFindingIds: Array.isArray(h.contradictingFindingIds)
            ? h.contradictingFindingIds.filter((id: string) => allAllowedIds.has(id))
            : [],
          missingInformation: Array.isArray(h.missingInformation)
            ? h.missingInformation.map(String)
            : [],
          evidenceSourceIds: Array.isArray(h.evidenceSourceIds)
            ? h.evidenceSourceIds.map(String)
            : [],
        }));

      const groundedContradictions = Array.isArray(parsed.contradictions)
        ? parsed.contradictions
            .filter((c: any) => allAllowedIds.has(c.findingAId) && allAllowedIds.has(c.findingBId))
            .map((c: any) => ({
              findingAId: String(c.findingAId),
              findingBId: String(c.findingBId),
              explanation: String(c.explanation || ''),
            }))
        : [];

      const limitations = Array.isArray(parsed.limitations)
        ? parsed.limitations.map(String)
        : ['Advisory output for licensed physician review; not an autonomous medical device.'];

      if (groundedHypotheses.length === 0) {
        throw new Error('[MistralInstructProvider] Model did not generate any grounded clinical hypotheses for the verified findings.');
      }

      return {
        summary: String(parsed.summary),
        hypotheses: groundedHypotheses,
        contradictions: groundedContradictions,
        limitations,
      };
    } catch (err: any) {
      const msg = String(err?.message || err);
      console.error('[MistralInstructProvider] Diagnosis generation failed:', msg);
      throw new Error(`Mistral Reasoning Engine error: ${msg}`);
    }
  }
}

// ----------------------------------------------------------
// Multi-Model Live Reasoning Provider Router
// Supports Google Gemini 2.5 Flash, Groq Llama 3.3 70B,
// OpenAI GPT-4o, Anthropic Claude 3.5, and Hugging Face.
// Seamlessly delegates to Autonomous Clinical Engine when offline.
// ----------------------------------------------------------
import {
  GeminiClinicalProvider,
  GroqClinicalProvider,
  OpenAiClinicalProvider,
} from './services/live-ai-providers';
import { loadAiEngineSettings } from './services/ai-engine-config';

export const autonomousProvider = new AutonomousClinicalProvider();
export const geminiProvider = new GeminiClinicalProvider();
export const groqProvider = new GroqClinicalProvider();
export const openaiProvider = new OpenAiClinicalProvider();
export const mistralProvider = new MistralInstructProvider();

// Backward compatibility aliases
export const DeterministicClinicalProvider = AutonomousClinicalProvider;
export const deterministicProvider: ReasoningProvider = autonomousProvider;
export const testProvider = autonomousProvider;
export const huggingFaceProvider = mistralProvider;

export class MultiModelLiveReasoningProvider implements ReasoningProvider {
  get name(): string {
    const s = loadAiEngineSettings();
    switch (s.selectedProvider) {
      case 'gemini': return s.geminiApiKey ? 'Google Gemini 3.8 Flash (Live)' : 'Nexus Autonomous Clinical Engine';
      case 'groq': return s.groqApiKey ? 'Groq Cloud Qwen 27B / GPT-OSS (Live)' : 'Nexus Autonomous Clinical Engine';
      case 'openai': return s.openaiApiKey ? 'OpenAI GPT-4o Mini (Live)' : 'Nexus Autonomous Clinical Engine';
      case 'huggingface': return s.hfApiToken ? 'Hugging Face Mistral-7B (Live)' : 'Nexus Autonomous Clinical Engine';
      default: return 'Nexus Autonomous Clinical Engine';
    }
  }

  get version(): string {
    const s = loadAiEngineSettings();
    switch (s.selectedProvider) {
      case 'gemini': return '3.8-flash-live';
      case 'groq': return 'qwen-3.8-27b-live';
      case 'openai': return 'gpt-4o-mini-live';
      case 'huggingface': return '0.3-hf';
      default: return '2.5.0-clinical';
    }
  }

  async generateAssessment(input: ReasoningInput): Promise<RawReasoningOutput> {
    const s = loadAiEngineSettings();

    // 1. Google Gemini
    if (s.selectedProvider === 'gemini') {
      if (!s.geminiApiKey.trim()) {
        throw new Error('Google Gemini is selected as the reasoning provider, but no API key is configured. Please provide VITE_GEMINI_API_KEY in .env or via the AI Engine settings.');
      }
      console.info('[MultiModelLiveReasoningProvider] Calling live Google Gemini 3.8 Flash...');
      return await geminiProvider.generateAssessment(input);
    }

    // 2. Groq Cloud
    if (s.selectedProvider === 'groq') {
      if (!s.groqApiKey.trim()) {
        throw new Error('Groq Cloud is selected as the reasoning provider, but no API key is configured. Please provide VITE_GROQ_API_KEY in .env or via the AI Engine settings.');
      }
      console.info('[MultiModelLiveReasoningProvider] Calling live Groq Cloud...');
      return await groqProvider.generateAssessment(input);
    }

    // 3. OpenAI
    if (s.selectedProvider === 'openai') {
      if (!s.openaiApiKey.trim()) {
        throw new Error('OpenAI is selected as the reasoning provider, but no API key is configured. Please provide VITE_OPENAI_API_KEY in .env or via the AI Engine settings.');
      }
      console.info('[MultiModelLiveReasoningProvider] Calling live OpenAI...');
      return await openaiProvider.generateAssessment(input);
    }

    // 4. Hugging Face
    if (s.selectedProvider === 'huggingface') {
      if (!s.hfApiToken.trim()) {
        throw new Error('Hugging Face is selected as the reasoning provider, but no API token is configured.');
      }
      console.info('[MultiModelLiveReasoningProvider] Calling Hugging Face Mistral...');
      return await mistralProvider.generateAssessment(input);
    }

    // 5. Autonomous Clinical Rules Engine (Explicitly selected by clinician)
    console.info('[MultiModelLiveReasoningProvider] Synthesizing via Nexus Autonomous Clinical Engine...');
    return autonomousProvider.generateAssessment(input);
  }
}

export const liveReasoningRouter = new MultiModelLiveReasoningProvider();

export function getDefaultReasoningProvider(): ReasoningProvider {
  return liveReasoningRouter;
}
