// ============================================================
// src/lib/intelligence/kb-reasoning-engine.ts
// Generic Knowledge-Base Reasoning Engine
//
// This engine has ZERO knowledge of any specific disease.
// It operates entirely on:
//   1. ExtractedFeatures (what this patient has)
//   2. CLINICAL_DISEASE_KB (the data-driven disease definitions)
//
// Algorithm per KB entry:
//   1. Eligibility gate: skip if no requiredFeatureSet is satisfied
//   2. Hard exclusion gate: skip if any hardExclusion feature is present
//   3. Score = baseScore
//          + SUM(weight for each supportingFeature present)
//          + SUM(-weight for each contradictingFeature present)
//   4. Status upgrade: promote to 'Supported' if upgradeToSupportedIf criteria met
//   5. Filter: discard if score < minScoreToAppear
//   6. Sort descending by score, return top N
//
// No if/else blocks per disease. No magic numbers per disease.
// Adding a new disease = adding one object to clinical-disease-kb.ts.
// ============================================================

import { ExtractedFeatures, matchF, matchL } from './feature-extractor';
import { CLINICAL_DISEASE_KB, DiseaseKbEntry } from '../knowledge/clinical-disease-kb';

export interface KbScoredCandidate {
  id: string;
  label: string;
  status: 'Supported' | 'Uncertain' | 'Contradicted';
  score: number;
  rationale: string;
  supportingFindingIds: string[];
  contradictingFindingIds: string[];
  missingInformation: string[];
  evidenceSourceIds: string[];
}

// ── Check whether a single requiredFeatureSet is fully satisfied ──
function featureSetSatisfied(
  features: ExtractedFeatures,
  featureSet: Array<keyof ExtractedFeatures>
): boolean {
  return featureSet.every((f) => {
    const val = features[f];
    return val === true; // only boolean true counts as present
  });
}

// ── Check eligibility: at least ONE requiredFeatureSet is satisfied ──
function isEligible(features: ExtractedFeatures, entry: DiseaseKbEntry): boolean {
  if (entry.requiredFeatureSets.length === 0) return true;
  return entry.requiredFeatureSets.some((set) => featureSetSatisfied(features, set));
}

// ── Check hard exclusions ─────────────────────────────────────────
function isHardExcluded(features: ExtractedFeatures, entry: DiseaseKbEntry): boolean {
  return entry.hardExclusions.some((f) => features[f] === true);
}

// ── Compute evidence score ─────────────────────────────────────────
function computeScore(features: ExtractedFeatures, entry: DiseaseKbEntry): number {
  let score = entry.baseScore;

  for (const sf of entry.supportingFeatures) {
    if (features[sf.feature] === true) {
      score += sf.weight;
    }
  }

  for (const cf of entry.contradictingFeatures) {
    if (features[cf.feature] === true) {
      score += cf.weight; // weight is negative
    }
  }

  return score;
}

// ── Determine confidence status ────────────────────────────────────
function determineStatus(
  features: ExtractedFeatures,
  entry: DiseaseKbEntry,
  score: number
): 'Supported' | 'Uncertain' {
  if (entry.upgradeToSupportedIf) {
    const upgraded = entry.upgradeToSupportedIf.some((set) =>
      featureSetSatisfied(features, set)
    );
    if (upgraded) return 'Supported';
  }
  return entry.defaultStatus;
}

// ── Collect finding/lab IDs that support or contradict ────────────
function collectSupportingIds(
  features: ExtractedFeatures,
  entry: DiseaseKbEntry,
  findings: Array<{ id: string; label: string; value?: string; category?: string }>,
  labs: Array<{ id: string; testName: string; value: string; status: string; interpretation: string }>
): string[] {
  const ids: string[] = [];
  for (const sf of entry.supportingFeatures) {
    if (features[sf.feature] === true) {
      // Look up the actual finding/lab IDs that matched this feature
      // We use the feature name as a keyword hint — this is a best-effort approach
      const kw = sf.feature
        .replace(/([A-Z])/g, ' $1')
        .toLowerCase()
        .trim()
        .split(' ');
      ids.push(
        ...matchF(findings, kw).slice(0, 2),
        ...matchL(labs, kw).slice(0, 1)
      );
    }
  }
  return [...new Set(ids)].slice(0, 8);
}

// ── Main KB scoring engine ─────────────────────────────────────────
export function runKbReasoningEngine(
  features: ExtractedFeatures,
  findings: Array<{ id: string; label: string; value?: string; category?: string }>,
  labs: Array<{ id: string; testName: string; value: string; status: string; interpretation: string }>,
  topN: number = 4,
  customKb: DiseaseKbEntry[] = CLINICAL_DISEASE_KB
): KbScoredCandidate[] {
  const candidates: KbScoredCandidate[] = [];

  for (const entry of customKb) {
    // 1. Hard exclusion gate
    if (isHardExcluded(features, entry)) continue;

    // 2. Eligibility gate
    if (!isEligible(features, entry)) continue;

    // 3. Score
    const score = computeScore(features, entry);

    // 4. Threshold filter
    if (score < entry.minScoreToAppear) continue;

    // 5. Status
    const status = determineStatus(features, entry, score);

    // 6. Collect IDs
    const supportingFindingIds = collectSupportingIds(features, entry, findings, labs);

    candidates.push({
      id: entry.id,
      label: entry.label,
      status,
      score,
      rationale: entry.rationaleTemplate,
      supportingFindingIds,
      contradictingFindingIds: [],
      missingInformation: entry.missingInformation,
      evidenceSourceIds: [],
    });
  }

  // Sort by score descending, return top N
  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, topN);
}

// ── Dynamic fallback when KB returns no candidates ────────────────
export function buildFallbackCandidate(features: ExtractedFeatures): KbScoredCandidate {
  // Determine organ system from active features — no disease names in code
  let organSystem = 'Systemic';
  let keyFeatureText = 'clinical presentation requiring comprehensive workup';

  if (features.cardiacArrest) {
    organSystem = 'Critical / Resuscitation';
    keyFeatureText = 'cardiorespiratory arrest or profound haemodynamic collapse';
  } else if (features.hemiparesis || features.aphasia || features.alteredConsciousness) {
    organSystem = 'Neurological';
    keyFeatureText = 'focal neurological deficit or altered sensorium';
  } else if (features.chestPainSubsternal || features.elevatedTroponin) {
    organSystem = 'Cardiopulmonary';
    keyFeatureText = 'chest pain or cardiac biomarker abnormality';
  } else if (features.dyspnea || features.cough || features.hypoxemia) {
    organSystem = 'Respiratory';
    keyFeatureText = 'acute respiratory symptoms and/or hypoxaemia';
  } else if (features.abdominalPain || features.haematemesis || features.melena) {
    organSystem = 'Gastrointestinal';
    keyFeatureText = 'acute abdominal or gastrointestinal pathology';
  } else if (features.cvaTenderness || features.dysuria || features.oliguria) {
    organSystem = 'Renal / Urological';
    keyFeatureText = 'urinary tract or renal involvement';
  } else if (features.fever && features.tropicalTravel) {
    organSystem = 'Infectious / Tropical';
    keyFeatureText = 'febrile illness with endemic exposure history';
  } else if (features.fever) {
    organSystem = 'Infectious / Inflammatory';
    keyFeatureText = 'systemic febrile inflammatory response';
  } else if (features.pelvicPain || features.amenorrhea) {
    organSystem = 'Gynaecological';
    keyFeatureText = 'pelvic or reproductive tract pathology';
  }

  return {
    id: 'fallback-workup',
    label: `Acute ${organSystem} Syndrome — Targeted Workup In Progress`,
    status: 'Uncertain',
    score: 1,
    rationale: `Dynamic syndromic inference indicates ${keyFeatureText}. Active clinical features have been extracted and organ system localized. Targeted specialist evaluation and investigation protocol recommended.`,
    supportingFindingIds: features._findingIds.slice(0, 4),
    contradictingFindingIds: [],
    missingInformation: [
      `Targeted diagnostic imaging and laboratory panel for ${organSystem} pathology`,
      'Serial vital sign trajectory and response to initial supportive therapy',
      'Appropriate specialist team consultation',
    ],
    evidenceSourceIds: [],
  };
}
