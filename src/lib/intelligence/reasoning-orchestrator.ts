// ============================================================
// src/lib/intelligence/reasoning-orchestrator.ts
// Phase 6F: Reasoning Orchestrator
// Main pipeline: Context → DataQuality → Evidence → Provider → Validate → Ground → Assessment
// This is the component that makes Nexus an orchestration layer,
// not simply an LLM wrapper.
// ============================================================

import { FullSyntheticCase } from '../../data/cases/mockCasesData';
import {
  NexusAssessment,
  NexusFinding,
  NexusRecommendation,
  DetectedContradiction,
  AssessmentEvidenceSource,
} from '../../domain/nexus-assessment';
import { ReasoningProvider } from './reasoning-provider';
import { runDataQualityChecks } from './data-quality-service';
import { retrieveEvidenceForCase } from './evidence-service';
import { validateAssessmentOutput, validateGrounding } from './nexus-assessment-schema';
import { validateCaseIsolation } from './case-isolation-validator';
import { buildEvidenceGraph, auditReasoningOutput } from './evidence-auditor';
import { buildReasoningContext } from './context-builder';

// ----------------------------------------------------------
// Orchestration options
// ----------------------------------------------------------
export interface AnalysisStageInfo {
  stageIndex: number;
  totalStages: number;
  stageName: string;
  detail: string;
}

export interface OrchestrationOptions {
  caseId: string;
  purpose?: string;
  onStageProgress?: (stage: AnalysisStageInfo) => void;
}

// ----------------------------------------------------------
// Main orchestration function
// ----------------------------------------------------------
export async function runNexusAnalysis(
  activeCase: FullSyntheticCase,
  provider: ReasoningProvider,
  options: OrchestrationOptions
): Promise<NexusAssessment> {
  const now = new Date().toISOString();
  const assessmentId = `assess-${Date.now()}`;

  // Helper for staged delay so UI transitions are perceptible
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  // ── Stage 0: Hard Case Isolation & Provenance Validation ────
  const isolationResult = validateCaseIsolation(activeCase, assessmentId);
  const isolatedCase = isolationResult.isolatedCase;
  const evidenceGraph = buildEvidenceGraph(isolatedCase);

  // ── Stage 1: Data Quality (deterministic) ──────────────────
  options.onStageProgress?.({
    stageIndex: 1,
    totalStages: 4,
    stageName: 'Data Quality & Bounds Check',
    detail: 'Auditing 18 safety boundaries, vital ranges, and unverified AI extraction flags...',
  });
  await sleep(350);

  const qualityResult = runDataQualityChecks({
    findings: isolatedCase.findings,
    investigations: isolatedCase.investigations,
    informationGaps: isolatedCase.informationGaps,
  });

  // ── Stage 2: Evidence Retrieval & Dense Ranking ────────────
  options.onStageProgress?.({
    stageIndex: 2,
    totalStages: 4,
    stageName: 'MedCPT & PubMed Live Evidence Retrieval',
    detail: 'Retrieving guideline benchmarks and querying live PubMed/Europe PMC biomedical literature...',
  });
  await sleep(400);
  const evidenceMap = await retrieveEvidenceForCase(
    isolatedCase.overview.id,
    isolatedCase.hypotheses.map((h) => ({ id: h.id, title: h.title }))
  );

  // Flatten all evidence for reasoning context
  const allEvidence: Array<{ id: string; title: string; sourceType: string; relationship?: string; excerpt?: string }> = [];
  const evidenceSourcesList: AssessmentEvidenceSource[] = [];
  let rank = 1;

  evidenceMap.forEach((results) => {
    results.forEach((r) => {
      if (!allEvidence.find((e: any) => e.id === r.source.id)) {
        allEvidence.push({
          id: r.source.id,
          title: r.source.title,
          sourceType: r.source.sourceType,
          relationship: r.relationship,
          excerpt: r.excerpt,
        });
        evidenceSourcesList.push({
          evidenceSourceId: r.source.id,
          retrievalRank: rank++,
          relevanceScore: r.relevanceScore,
        });
      }
    });
  });

  // ── Step 3: Build Context ─────────────────────────────────
  const scope = {
    purpose: options.purpose ?? 'CASE_REVIEW',
    allowedOutputs: [
      'Identify candidate hypotheses from verified findings',
      'Summarize relevant evidence',
      'Identify missing information',
      'Detect potential contradictions',
      'State uncertainty and limitations',
    ],
    prohibitedOutputs: [
      'Make a definitive diagnosis',
      'Recommend specific treatment or medication',
      'Reference findings not in the supplied context',
      'Produce numeric probability or confidence scores',
      'Override clinician judgment',
    ],
  };

  const reasoningInput = buildReasoningContext(isolatedCase, allEvidence, scope);

  // ── Safety boundary check ────────────────────────
  if (qualityResult.isReasoningBlocked) {
    return buildBlockedAssessment(assessmentId, isolatedCase.overview.id, qualityResult, now, provider);
  }

  // ── Stage 3: Falconsai Clinical Synthesis ────────────────
  options.onStageProgress?.({
    stageIndex: 3,
    totalStages: 4,
    stageName: 'Falconsai Clinical Synthesis',
    detail: 'Generating grounded clinical narrative from retrieved evidence and verified findings...',
  });

  const rawOutput = await provider.generateAssessment(reasoningInput);

  // ── Stage 3B: Evidence Auditor (Contamination Purge & Ground Truth Gate) ────
  const { auditedOutput, report: auditReport } = auditReasoningOutput(rawOutput, evidenceGraph);

  // ── Step 6: Schema Validation ────────────────────────────
  const schemaValidation = validateAssessmentOutput(auditedOutput);
  if (!schemaValidation.valid) {
    console.error('[Nexus] Schema validation failed:', schemaValidation.errors);
    return buildBlockedAssessment(assessmentId, isolatedCase.overview.id, qualityResult, now, provider);
  }

  // ── Stage 4: 18-Rule Grounding Validation ─────────────────
  options.onStageProgress?.({
    stageIndex: 4,
    totalStages: 4,
    stageName: '18-Rule Grounding Validation',
    detail: 'Verifying all output references against case context. Excluding hallucinated IDs...',
  });
  await sleep(250);

  const contextFindingIds = new Set(isolatedCase.findings.map((f) => f.id));
  const contextEvidenceIds = new Set(allEvidence.map((e: any) => e.id));
  const groundingValidation = validateGrounding(auditedOutput, contextFindingIds, contextEvidenceIds);
  // Log warnings — unresolvable evidence IDs get excluded
  if (groundingValidation.warnings.length > 0) {
    console.warn('[Nexus] Grounding warnings:', groundingValidation.warnings);
  }

  // ── Step 8: Build NexusAssessment ────────────────────────
  // Each hypothesis → one SUPPORT nexus finding
  // Each contradiction → one CONTRADICTION nexus finding
  // Information gaps → MISSING_INFORMATION findings
  const nexusFindings: NexusFinding[] = [];
  let findingSeq = 0;

  // Hypothesis findings
  for (const h of auditedOutput.hypotheses) {
    const supportIds = h.supportingFindingIds.filter((id) => contextFindingIds.has(id));
    const contradictIds = h.contradictingFindingIds.filter((id) => contextFindingIds.has(id));
    const evIds = h.evidenceSourceIds.filter((id) => contextEvidenceIds.has(id));

    nexusFindings.push({
      id: `nf-${assessmentId}-hyp-${findingSeq++}`,
      assessmentId,
      findingType: 'SUPPORT',
      content: `${h.label}: ${h.rationale}`,
      status: 'UNREVIEWED',
      findingIds: [...supportIds, ...contradictIds],
      evidenceSourceIds: evIds,
      createdAt: now,
    });
  }

  // Contradiction findings (AI-detected)
  for (const c of auditedOutput.contradictions) {
    const aGrounded = contextFindingIds.has(c.findingAId);
    const bGrounded = contextFindingIds.has(c.findingBId);
    nexusFindings.push({
      id: `nf-${assessmentId}-contra-${findingSeq++}`,
      assessmentId,
      findingType: 'CONTRADICTION',
      content: c.explanation,
      status: 'UNREVIEWED',
      findingIds: [
        ...(aGrounded ? [c.findingAId] : []),
        ...(bGrounded ? [c.findingBId] : []),
      ],
      evidenceSourceIds: [],
      createdAt: now,
    });
  }

  // Missing information findings (top 3 across all hypotheses)
  const allMissing = auditedOutput.hypotheses.flatMap((h) => h.missingInformation);
  const uniqueMissing = [...new Set(allMissing)].slice(0, 3);
  for (const gap of uniqueMissing) {
    nexusFindings.push({
      id: `nf-${assessmentId}-gap-${findingSeq++}`,
      assessmentId,
      findingType: 'MISSING_INFORMATION',
      content: gap,
      status: 'UNREVIEWED',
      findingIds: [],
      evidenceSourceIds: [],
      createdAt: now,
    });
  }

  const contradictions: DetectedContradiction[] = [
    // From deterministic quality layer
    ...qualityResult.conflictingMeasurements.map((c, i) => ({
      id: `det-contra-${i}`,
      findingAId: 'measurement',
      findingBId: 'measurement',
      explanation: c.explanation,
      severity: 'MODERATE' as const,
    })),
    // From reasoning output (grounded)
    ...auditedOutput.contradictions
      .filter((c) => contextFindingIds.has(c.findingAId) && contextFindingIds.has(c.findingBId))
      .map((c, i) => ({
        id: `ai-contra-${i}`,
        findingAId: c.findingAId,
        findingBId: c.findingBId,
        explanation: c.explanation,
        severity: 'LOW' as const,
      })),
    // Ungrounded contradictions (IDs not in context — keep explanation only)
    ...auditedOutput.contradictions
      .filter((c) => !contextFindingIds.has(c.findingAId) || !contextFindingIds.has(c.findingBId))
      .map((c, i) => ({
        id: `ai-contra-ungrounded-${i}`,
        findingAId: 'ungrounded',
        findingBId: 'ungrounded',
        explanation: c.explanation,
        severity: 'LOW' as const,
      })),
  ];

  const recommendations: NexusRecommendation[] = [
    ...(qualityResult.unverifiedAIFindings.length > 0
      ? [
          {
            id: `rec-${assessmentId}-0`,
            assessmentId,
            category: 'REVIEW' as const,
            content: `${qualityResult.unverifiedAIFindings.length} AI-extracted finding(s) require clinician verification before they can contribute to reasoning.`,
            rationale: 'Unverified AI output must not be treated as clinical fact.',
            status: 'PROPOSED' as const,
            createdAt: now,
          },
        ]
      : []),
    ...(qualityResult.pendingInvestigations.length > 0
      ? [
          {
            id: `rec-${assessmentId}-1`,
            assessmentId,
            category: 'INFORMATION' as const,
            content: `${qualityResult.pendingInvestigations.length} diagnostic test(s) currently in progress awaiting results: ${qualityResult.pendingInvestigations.map((inv) => inv.testName || inv.id).join(', ')}. Reassess differential upon report entry.`,
            rationale: 'In-flight laboratory or imaging results may materially shift hypothesis probability.',
            status: 'PROPOSED' as const,
            createdAt: now,
          },
        ]
      : []),
    // ── 3-Check Investigation Recommendation Filter ────────────────
    // Check 1: Already available? — uses the structured investigationResults ONLY.
    //          HPI / chart free-text is intentionally excluded to prevent the same
    //          contamination vector that polluted hasFeature() in the provider.
    // Check 2: Clinically relevant to a hypothesis the engine actually raised?
    // Check 3: Not already documented as a completed finding in the findings list?
    ...auditedOutput.hypotheses
      .flatMap((h) => h.missingInformation)
      .filter((m, i, arr) => arr.indexOf(m) === i)
      .filter((item) => {
        const itemLower = item.toLowerCase();

        // ── Check 1: Already performed? (STRUCTURED LOOKUP ONLY) ────────────
        // An investigation is "already done" only if its result is present in the
        // structured investigations array — not just mentioned in free-text HPI.
        const completedTests = (isolatedCase.investigations || [])
          .filter((inv) => inv.result !== undefined)
          .map((inv) => inv.testName.toLowerCase());

        const completedFindingLabels = (isolatedCase.findings || []).map((f) =>
          f.label.toLowerCase()
        );

        const isAlreadyDone = (testKeywords: string[]) =>
          completedTests.some((t) => testKeywords.some((kw) => t.includes(kw))) ||
          completedFindingLabels.some((f) => testKeywords.some((kw) => f.includes(kw)));

        // Appendix ultrasound / CT abdomen
        if (/ultrasound.*appendix|appendix.*ultrasound|ct.*abdomen|ct abdomen\/pelvis/i.test(itemLower)) {
          if (isAlreadyDone(['ultrasound', 'sonograph', 'usg', 'ct abdomen', 'ct scan'])) return false;
        }
        // Chest X-ray / CXR
        if (/chest radiograph|chest x-ray|cxr/i.test(itemLower)) {
          if (isAlreadyDone(['chest x-ray', 'cxr', 'chest radiograph', 'chest imaging'])) return false;
        }
        // Head CT
        if (/head ct|ct head|brain ct|ct brain|non-contrast ct/i.test(itemLower)) {
          if (isAlreadyDone(['head ct', 'ct head', 'brain ct', 'non-contrast ct'])) return false;
        }
        // Troponin
        if (/troponin/i.test(itemLower)) {
          if (isAlreadyDone(['troponin'])) return false;
        }
        // Blood cultures
        if (/blood culture/i.test(itemLower)) {
          if (isAlreadyDone(['blood culture'])) return false;
        }
        // Lactate
        if (/lactate/i.test(itemLower)) {
          if (isAlreadyDone(['lactate', 'lactic'])) return false;
        }
        // FBC / CBC
        if (/full blood count|fbc|complete blood count|cbc/i.test(itemLower)) {
          if (isAlreadyDone(['full blood count', 'fbc', 'cbc', 'wbc', 'white blood', 'haemoglobin', 'hemoglobin'])) return false;
        }
        // CRP
        if (/c-reactive protein|crp/i.test(itemLower)) {
          if (isAlreadyDone(['crp', 'c-reactive'])) return false;
        }
        // Urine microscopy
        if (/urine microscopy|urinalysis|urine culture/i.test(itemLower)) {
          if (isAlreadyDone(['urine', 'urinalysis', 'urine mc', 'mcs'])) return false;
        }

        // Echocardiography / TTE / TEE
        if (/echocardiogra|transesophageal|transthoracic|echo\b/i.test(itemLower)) {
          if (isAlreadyDone(['echocardiogra', 'transesophageal', 'transthoracic', 'tee', 'tte'])) return false;
        }

        // ── Check 2: Clinical relevance gates ──────────────────────────────
        // Troponin: only if cardiac ischemia hypothesis was raised OR affirmative
        // chest pain is present in the evidence graph (explicit denials excluded).
        if (/troponin/i.test(itemLower)) {
          const hasCardiacHypothesis = auditedOutput.hypotheses.some((h) =>
            /coronary|myocardial|stemi|angina|cardiac\s*ischemia|acs/i.test(h.label)
          );
          if (!hasCardiacHypothesis && !evidenceGraph.hasChestPain) return false;
        }

        // Pan-cultures / broad sepsis workup: only if sepsis with organ dysfunction was raised
        if (/pan-culture|sputum.*culture|blood.*x2|cultures.*x2/i.test(itemLower)) {
          const hasSepsisOD = auditedOutput.hypotheses.some((h) =>
            /sepsis.*organ|systemic sepsis|septic shock|bacteremia|endocarditis/i.test(h.label)
          );
          if (!hasSepsisOD) return false;
        }

        // Serial lactate: only if a sepsis hypothesis was raised
        if (/serial.*lactate|lactate kinetics/i.test(itemLower)) {
          const hasSepsis = auditedOutput.hypotheses.some((h) => /sepsis|septic/i.test(h.label));
          if (!hasSepsis) return false;
        }

        // ── ESI 1 Resuscitation Bypass: Filter out deferred imaging / labs in arrest ──
        const isEsi1ArrestCase =
          auditedOutput.hypotheses.some((h) =>
            /cardiac arrest|ventricular fibrillation|cardiogenic shock|anaphylactic shock|tension pneumothorax/i.test(h.label)
          ) || auditedOutput.summary.includes('ESI 1 RESUSCITATION');

        if (isEsi1ArrestCase) {
          // Patient is actively in cardiac or respiratory arrest / profound shock
          // Drop routine radiology, sputum cultures, or non-bedside delayed investigations
          if (/sputum|chest radiograph|cxr\b|outpatient|spirometry/i.test(itemLower)) {
            return false;
          }
        }

        return true;
      })
      .slice(0, 4)
      .map((m, i) => {
        const isEmergencyIntervention =
          /cpr|defibrillat|airway|intubat|epinephrine|bvm|pocus|resuscitat|iv\/io/i.test(m);
        return {
          id: `rec-${assessmentId}-inv-${i}`,
          assessmentId,
          category: (isEmergencyIntervention ? 'SAFETY' : 'INVESTIGATION') as NexusRecommendation['category'],
          content: m,
          rationale: isEmergencyIntervention
            ? 'CRITICAL ESI 1 RESUSCITATION: Immediate life-saving intervention taking absolute precedence in resuscitation bay.'
            : 'Identified as essential, unperformed diagnostic data required for clinical decision support.',
          status: 'PROPOSED' as const,
          createdAt: now,
        };
      }),
  ];

  return {
    id: assessmentId,
    caseId: isolatedCase.overview.id,
    status: 'REVIEW_REQUIRED',
    summary: auditedOutput.summary,
    dataCompleteness: qualityResult.missingCriticalData.length > 0 ? 'LOW' : qualityResult.pendingInvestigations.length > 0 ? 'MODERATE' : 'HIGH',
    evidenceConsistency: qualityResult.conflictingMeasurements.length > 0 ? 'CONFLICTING' : 'MODERATE',
    limitations: auditedOutput.limitations,
    modelName: provider.name,
    modelVersion: provider.version,
    promptVersion: '7A.0-Audited',
    pipelineVersion: '7A.0-Audited',
    createdAt: now,
    nexusFindings,
    recommendations,
    contradictions,
    evidenceSources: evidenceSourcesList,
    safetyBoundary: qualityResult.safetyBoundary,
    safetyBoundaryReason: qualityResult.safetyBoundaryReason,
  };
}

// ----------------------------------------------------------
// Build a blocked assessment when data is insufficient
// ----------------------------------------------------------
function buildBlockedAssessment(
  id: string,
  caseId: string,
  quality: ReturnType<typeof runDataQualityChecks>,
  now: string,
  provider: ReasoningProvider
): NexusAssessment {
  return {
    id,
    caseId,
    status: 'REVIEW_REQUIRED',
    summary: 'Nexus cannot produce a grounded assessment with the currently available verified information.',
    dataCompleteness: 'LOW',
    evidenceConsistency: 'HIGH',
    limitations: [
      quality.safetyBoundaryReason ?? 'Insufficient data for assessment.',
      'No AI reasoning was performed. Assessment is blocked by deterministic safety gate.',
    ],
    modelName: provider.name,
    modelVersion: provider.version,
    promptVersion: '6F.1',
    pipelineVersion: '6F.1',
    createdAt: now,
    nexusFindings: [],
    recommendations: [],
    contradictions: [],
    evidenceSources: [],
    safetyBoundary: quality.safetyBoundary,
    safetyBoundaryReason: quality.safetyBoundaryReason,
  };
}
