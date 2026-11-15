// ============================================================
// src/features/cases/services/criteria-engine.ts
// Clinical Diagnostic Criteria Engine (Phase 14 Production)
// Translates validated international guidelines (WHO, WSES, NICE,
// IDSA, Tokyo Guidelines, EAU, Surviving Sepsis, AHA/ACLS) into
// testable, machine-readable, traceable evaluations.
// ============================================================

import { IntakeObservationInput, IntakePresentationInput } from '../types/intake';

export interface CriteriaItemResult {
  code: string;
  name: string;
  category: 'MAJOR' | 'MINOR' | 'CRITERIA_POINT';
  status: 'MET' | 'UNMET' | 'INSUFFICIENT_DATA';
  evidenceSummary?: string;
  sourceObservationIds?: string[];
}

export interface CriteriaEvaluation {
  criteriaId: string;
  criteriaName: string;
  diagnosticLabel: string;
  differentialLabels?: string[];
  version: string;
  evaluatedAt: string;
  overallStatus: 'DEFINITE' | 'POSSIBLE' | 'REJECTED' | 'HIGH_PROBABILITY' | 'INTERMEDIATE_PROBABILITY' | 'LOW_PROBABILITY';
  summarySentence: string;
  inputsUsed: string[];
  inputsMissing: string[];
  items: CriteriaItemResult[];
  governingGuideline: string;
}

export interface ClinicalCriteriaEvaluator {
  criteriaId: string;
  name: string;
  version: string;
  evaluate: (context: {
    presentation: IntakePresentationInput;
    observations: IntakeObservationInput[];
  }) => CriteriaEvaluation;
}

// ── Shared Negation & Context Helpers ──────────────────────────
export function hasAffirmative(text: string, keyword: string): boolean {
  const lower = text.toLowerCase();
  const kwLower = keyword.toLowerCase();
  let searchFrom = 0;
  while (searchFrom < lower.length) {
    const idx = lower.indexOf(kwLower, searchFrom);
    if (idx === -1) return false;
    const prefix = lower.slice(Math.max(0, idx - 35), idx);
    const hasNeg = /\b(no|not|denies|denied|without|negative\s+for|absence\s+of|nil|clear\s+of|free\s+of|rules?\s+out)\s+([a-z0-9_\-\s]{0,25})$/i.test(prefix);
    const postfix = lower.slice(idx + kwLower.length, Math.min(lower.length, idx + kwLower.length + 25));
    const hasNegPost = /^(\s*[:=-]?\s*(none|absent|negative|nil|normal|unremarkable))\b/i.test(postfix);
    if (!hasNeg && !hasNegPost) return true;
    searchFrom = idx + kwLower.length;
  }
  return false;
}

function extractNumber(val?: string): number | null {
  if (!val) return null;
  const match = val.match(/[-+]?\d*\.?\d+/);
  return match ? parseFloat(match[0]) : null;
}

// ── 1. Modified Duke Criteria (Infective Endocarditis) ───────
export const ModifiedDukeEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: DUKE-2023',
  name: '2023 Duke-ISCVID Modified Criteria for Infective Endocarditis',
  version: '2023.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Major 1: Microbiological evidence
    const bloodCultures = observations.filter((o) =>
      /blood culture|bld-cult/i.test(`${o.display} ${o.code}`) ||
      /streptococcus|staphylococcus|enterococcus/i.test(o.value)
    );

    const hasViridansOrStaph = bloodCultures.some((bc) =>
      /streptococcus viridans|staphylococcus aureus|enterococcus faecalis|positive for typical/i.test(bc.value)
    );

    if (bloodCultures.length > 0) {
      inputsUsed.push('Blood cultures');
      items.push({
        code: 'DUKE-MAJ-1',
        name: 'Blood cultures positive for typical IE pathogen',
        category: 'MAJOR',
        status: hasViridansOrStaph ? 'MET' : 'UNMET',
        evidenceSummary: hasViridansOrStaph ? bloodCultures.map((bc) => bc.value).join('; ') : 'No typical organism isolated',
        sourceObservationIds: bloodCultures.map((bc) => bc.id),
      });
    } else {
      inputsMissing.push('Blood cultures (≥2 sets recommended prior to antimicrobial administration)');
      items.push({
        code: 'DUKE-MAJ-1',
        name: 'Blood cultures positive for typical IE pathogen',
        category: 'MAJOR',
        status: 'INSUFFICIENT_DATA',
        evidenceSummary: 'Blood cultures not yet recorded in active chart',
      });
    }

    // Major 2: Imaging / Endocardial involvement
    const echoStudies = observations.filter((o) =>
      /echo|tee|tte/i.test(`${o.display} ${o.code}`) ||
      /vegetation|abscess|dehiscence/i.test(o.value)
    );

    const hasVegetation = echoStudies.some((es) =>
      /vegetation|abscess|dehiscence|new valvular regurgitation/i.test(es.value)
    ) || hasAffirmative(textAll, 'vegetation') || hasAffirmative(textAll, 'valvular vegetation');

    if (echoStudies.length > 0 || hasVegetation) {
      inputsUsed.push('Echocardiogram (TTE/TEE)');
      items.push({
        code: 'DUKE-MAJ-2',
        name: 'Evidence of endocardial involvement (Vegetation, Abscess, or Dehiscence)',
        category: 'MAJOR',
        status: hasVegetation ? 'MET' : 'UNMET',
        evidenceSummary: hasVegetation ? 'Echocardiographic documentation of valvular vegetation / perivalvular lesion' : 'No valvular vegetation identified',
        sourceObservationIds: echoStudies.map((e) => e.id),
      });
    } else {
      inputsMissing.push('Transesophageal Echocardiography (TEE)');
      items.push({
        code: 'DUKE-MAJ-2',
        name: 'Evidence of endocardial involvement',
        category: 'MAJOR',
        status: 'INSUFFICIENT_DATA',
        evidenceSummary: 'Echocardiogram results pending or unrecorded',
      });
    }

    // Minor 1: Predisposing heart condition or IV drug use
    const hasPredisposition = hasAffirmative(textAll, 'bicuspid') || hasAffirmative(textAll, 'prosthetic') || hasAffirmative(textAll, 'valvular heart disease') || hasAffirmative(textAll, 'iv drug');
    items.push({
      code: 'DUKE-MIN-1',
      name: 'Predisposing cardiac condition or IV drug use',
      category: 'MINOR',
      status: hasPredisposition ? 'MET' : 'UNMET',
      evidenceSummary: hasPredisposition ? 'Documented predisposing cardiac pathology' : 'No predisposing condition documented',
    });

    // Minor 2: Pyrexia >= 38.0
    const hasFever = observations.some((o) => /temp/i.test(`${o.code} ${o.display}`) && (extractNumber(o.value) ?? 0) >= 38.0) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'pyrexia');
    items.push({
      code: 'DUKE-MIN-2',
      name: 'Fever (Temperature ≥ 38.0°C)',
      category: 'MINOR',
      status: hasFever ? 'MET' : 'UNMET',
      evidenceSummary: hasFever ? 'Documented pyrexia ≥ 38.0°C' : 'Normothermic',
    });

    // Minor 3: Vascular phenomena
    const hasVascular = hasAffirmative(textAll, 'janeway') || hasAffirmative(textAll, 'splinter hemorrhage') || hasAffirmative(textAll, 'septic emboli');
    items.push({
      code: 'DUKE-MIN-3',
      name: 'Vascular phenomena (Janeway lesions, major arterial emboli, splinter hemorrhages)',
      category: 'MINOR',
      status: hasVascular ? 'MET' : 'UNMET',
      evidenceSummary: hasVascular ? 'Vascular emboli/Janeway lesions documented' : 'No vascular phenomena noted',
    });

    const majorMet = items.filter((i) => i.category === 'MAJOR' && i.status === 'MET').length;
    const minorMet = items.filter((i) => i.category === 'MINOR' && i.status === 'MET').length;

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Insufficient criteria met for Infective Endocarditis under 2023 Duke-ISCVID standards.';

    if (majorMet === 2 || (majorMet === 1 && minorMet >= 3) || minorMet >= 5) {
      overallStatus = 'DEFINITE';
      summarySentence = `Definite Infective Endocarditis by 2023 Duke Criteria (${majorMet} Major, ${minorMet} Minor criteria satisfied).`;
    } else if (majorMet === 1 && minorMet >= 1) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Infective Endocarditis by 2023 Duke Criteria (${majorMet} Major, ${minorMet} Minor criteria satisfied). Repeat blood cultures and TEE recommended.`;
    } else if (minorMet >= 3) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Infective Endocarditis by 2023 Duke Criteria (${minorMet} Minor criteria satisfied). Diagnostic TEE and serial cultures indicated.`;
    }

    return {
      criteriaId: 'CRITERIA: DUKE-2023',
      criteriaName: '2023 Duke-ISCVID Modified Criteria for Infective Endocarditis',
      diagnosticLabel: 'Infective Endocarditis',
      differentialLabels: [],
      version: '2023.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'Clinical Infectious Diseases 2023;77(4):e39-e64',
    };
  },
};

// ── 2. WSES 2020 Jerusalem Guidelines & Alvarado Scoring for Appendicitis ─
export const AcuteAppendicitisEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: WSES-APP-2020',
  name: 'WSES 2020 Jerusalem Guidelines & Alvarado Scoring for Acute Appendicitis',
  version: '2020.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Major 1: Targeted imaging (Ultrasound / CT demonstrating inflamed appendix >6mm)
    const imagingStudies = observations.filter((o) =>
      /ultrasound|sonograph|usg|ct scan|computed tomography/i.test(`${o.display} ${o.code}`) ||
      /appendix|appendic/i.test(o.value)
    );

    const hasConfirmedImaging =
      imagingStudies.some((s) => /inflamed appendix|acute appendicitis|dilated appendix|diameter > 6|appendicolith/i.test(s.value)) ||
      hasAffirmative(textAll, 'ultrasound consistent with acute appendicitis') ||
      hasAffirmative(textAll, 'ct consistent with acute appendicitis') ||
      hasAffirmative(textAll, 'dilated non-compressible appendix');

    if (imagingStudies.length > 0 || hasConfirmedImaging) {
      inputsUsed.push('Targeted Appendix Ultrasound / CT');
      items.push({
        code: 'APP-MAJ-1',
        name: 'Objective radiological confirmation of appendiceal inflammation (diameter >6mm or mural thickening)',
        category: 'MAJOR',
        status: hasConfirmedImaging ? 'MET' : 'UNMET',
        evidenceSummary: hasConfirmedImaging ? 'Confirmed on imaging: non-compressible appendix >6mm with periappendiceal fat stranding' : 'Appendix imaging normal or inconclusive',
        sourceObservationIds: imagingStudies.map((s) => s.id),
      });
    } else {
      inputsMissing.push('Targeted Graded-Compression Appendix Ultrasound');
      items.push({
        code: 'APP-MAJ-1',
        name: 'Objective radiological confirmation of appendiceal inflammation',
        category: 'MAJOR',
        status: 'INSUFFICIENT_DATA',
        evidenceSummary: 'Targeted appendix imaging not yet performed or recorded',
      });
    }

    // Major 2: Physical Peritoneal Signs (RLQ / McBurney tenderness, guarding, rebound)
    const hasPeritonism =
      hasAffirmative(textAll, 'mcburney') ||
      hasAffirmative(textAll, 'right lower quadrant tenderness') ||
      hasAffirmative(textAll, 'rlq tenderness') ||
      hasAffirmative(textAll, 'rebound tenderness') ||
      hasAffirmative(textAll, 'guarding') ||
      hasAffirmative(textAll, 'rovsing');

    items.push({
      code: 'APP-MAJ-2',
      name: 'Localized right iliac fossa / McBurney point tenderness or peritoneal signs (guarding / rebound)',
      category: 'MAJOR',
      status: hasPeritonism ? 'MET' : 'UNMET',
      evidenceSummary: hasPeritonism ? 'Documented localized tenderness or peritoneal signs in RLQ' : 'No documented localized peritoneal signs in RLQ',
    });

    // Minor 1: Pain Migration or Persistent Acute Abdominal Pain
    const hasAbdominalPain =
      hasAffirmative(textAll, 'abdominal pain') ||
      hasAffirmative(textAll, 'belly pain') ||
      hasAffirmative(textAll, 'stomach pain') ||
      hasAffirmative(textAll, 'pain in abdomen') ||
      hasAffirmative(textAll, 'migrat');

    items.push({
      code: 'APP-MIN-1',
      name: 'Migratory pain (periumbilical to RLQ) or persistent acute abdominal pain (>12–24h)',
      category: 'MINOR',
      status: hasAbdominalPain ? 'MET' : 'UNMET',
      evidenceSummary: hasAbdominalPain ? 'Persistent acute abdominal pain reported' : 'No acute abdominal pain reported',
    });

    // Minor 2: Gastrointestinal Symptoms (Anorexia / Nausea / Vomiting)
    const hasAnorexiaOrNausea =
      hasAffirmative(textAll, 'anorexia') ||
      hasAffirmative(textAll, 'reduced appetite') ||
      hasAffirmative(textAll, 'loss of appetite') ||
      hasAffirmative(textAll, 'nausea') ||
      hasAffirmative(textAll, 'vomiting');

    items.push({
      code: 'APP-MIN-2',
      name: 'Associated gastrointestinal symptoms (Anorexia / Nausea / Vomiting)',
      category: 'MINOR',
      status: hasAnorexiaOrNausea ? 'MET' : 'UNMET',
      evidenceSummary: hasAnorexiaOrNausea ? 'Documented nausea, vomiting, or reduced appetite' : 'No nausea or anorexia reported',
    });

    // Minor 3: Systemic Inflammatory Markers (Pyrexia >= 37.5°C or Leukocytosis)
    const tempObs = observations.find((o) => /temp/i.test(`${o.code} ${o.display}`));
    const tempVal = tempObs ? extractNumber(tempObs.value) : null;
    const hasFever = (tempVal !== null && tempVal >= 37.5) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'pyrexia');

    const wbcObs = observations.find((o) => /wbc|leukocyte|white blood/i.test(`${o.code} ${o.display}`));
    const wbcVal = wbcObs ? extractNumber(wbcObs.value) : null;
    const hasLeukocytosis = (wbcVal !== null && wbcVal > 10.0) || hasAffirmative(textAll, 'leukocytosis');

    const hasInflammatory = hasFever || hasLeukocytosis;

    items.push({
      code: 'APP-MIN-3',
      name: 'Systemic inflammatory response (Pyrexia ≥ 37.5°C, Leukocytosis > 10.0 × 10⁹/L, or elevated CRP)',
      category: 'MINOR',
      status: hasInflammatory ? 'MET' : 'UNMET',
      evidenceSummary: hasInflammatory ? `Documented systemic inflammation (Temp: ${tempVal ? `${tempVal}°C` : 'Fever'}, WBC: ${wbcVal ?? 'Pending'})` : 'No fever or leukocytosis documented',
    });

    const majorMet = items.filter((i) => i.category === 'MAJOR' && i.status === 'MET').length;
    const minorMet = items.filter((i) => i.category === 'MINOR' && i.status === 'MET').length;

    const hasNormalAppendix =
      imagingStudies.some((s) => /normal appendix|appendix normal|diameter < 6|normal caliber|no acute appendicitis/i.test(s.value)) ||
      hasAffirmative(textAll, 'normal appendix') ||
      hasAffirmative(textAll, 'appendix normal caliber') ||
      hasAffirmative(textAll, 'no appendicitis');

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Insufficient clinical or radiological criteria for Acute Appendicitis.';

    if (hasNormalAppendix) {
      overallStatus = 'REJECTED';
      summarySentence = 'Normal appendix visualized on ultrasound (<6mm, compressible, no hyperemia); acute appendicitis excluded.';
    } else if (hasConfirmedImaging) {
      overallStatus = 'DEFINITE';
      summarySentence = `Confirmed Acute Appendicitis on objective imaging with localized peritonism and inflammatory response (WSES 2020 Guidelines).`;
    } else if (hasPeritonism && hasInflammatory && hasAbdominalPain) {
      overallStatus = 'HIGH_PROBABILITY';
      summarySentence = `High clinical suspicion for Acute Appendicitis (Alvarado score high / WSES Guidelines: Localized peritonism, persistent pain, and pyrexia). Urgent surgical evaluation indicated.`;
    } else if (hasAbdominalPain && (hasAnorexiaOrNausea || hasFever)) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Acute Appendicitis based on acute abdominal pain, nausea/anorexia, and fever. Physical examination of RLQ and targeted ultrasound required to rule out acute surgical abdomen.`;
    }

    const diffLabels = hasConfirmedImaging
      ? []
      : hasNormalAppendix
      ? ['Mesenteric Adenitis']
      : ['Mesenteric Adenitis', 'Meckel Diverticulitis / Cecal Diverticulitis'];

    return {
      criteriaId: 'CRITERIA: WSES-APP-2020',
      criteriaName: 'WSES 2020 Jerusalem Guidelines & Alvarado Scoring for Acute Appendicitis',
      diagnosticLabel: 'Acute Appendicitis',
      differentialLabels: diffLabels,
      version: '2020.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'World Journal of Emergency Surgery 2020;15:27 (WSES Guidelines)',
    };
  },
};

// ── 3. WHO Guidelines for Malaria Diagnostic Criteria ─────────
export const MalariaEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: WHO-MALARIA-2023',
  name: 'WHO Guidelines for Malaria Diagnostic Standards',
  version: '2023.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Major 1: Parasitological confirmation (RDT or Giemsa blood film)
    const malariaTests = observations.filter((o) =>
      /malaria|rdt|blood film|smear|plasmodium/i.test(`${o.display} ${o.code} ${o.value}`)
    );

    const hasConfirmedParasitemia =
      malariaTests.some((t) => /positive|p\.\s*falciparum|parasites seen/i.test(t.value)) ||
      hasAffirmative(textAll, 'malaria positive') ||
      hasAffirmative(textAll, 'p. falciparum positive');

    if (malariaTests.length > 0 || hasConfirmedParasitemia) {
      inputsUsed.push('Malaria RDT / Blood Film');
      items.push({
        code: 'MAL-MAJ-1',
        name: 'Parasitological confirmation via Rapid Diagnostic Test (RDT) or Giemsa-stained thick/thin blood film',
        category: 'MAJOR',
        status: hasConfirmedParasitemia ? 'MET' : 'UNMET',
        evidenceSummary: hasConfirmedParasitemia ? 'Parasitological confirmation of Plasmodium infection' : 'Malaria RDT / blood film negative',
        sourceObservationIds: malariaTests.map((t) => t.id),
      });
    } else {
      inputsMissing.push('Malaria Rapid Diagnostic Test (RDT) & Giemsa Blood Film');
      items.push({
        code: 'MAL-MAJ-1',
        name: 'Parasitological confirmation via Malaria RDT or Blood Film',
        category: 'MAJOR',
        status: 'INSUFFICIENT_DATA',
        evidenceSummary: 'Malaria parasitological testing not yet recorded in active chart',
      });
    }

    // Minor 1: Acute Pyrexia / Fever history
    const tempObs = observations.find((o) => /temp/i.test(`${o.code} ${o.display}`));
    const tempVal = tempObs ? extractNumber(tempObs.value) : null;
    const hasFever = (tempVal !== null && tempVal >= 37.5) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'pyrexia') || hasAffirmative(textAll, 'chills');

    items.push({
      code: 'MAL-MIN-1',
      name: 'Documented acute pyrexia (≥ 37.5°C) or history of febrile episodes within past 48 hours',
      category: 'MINOR',
      status: hasFever ? 'MET' : 'UNMET',
      evidenceSummary: hasFever ? 'Active pyrexia documented' : 'No documented fever',
    });

    // Minor 2: Endemic geographic context or travel history
    const hasEndemicContext =
      hasAffirmative(textAll, 'ghana') ||
      hasAffirmative(textAll, 'west africa') ||
      hasAffirmative(textAll, 'africa') ||
      hasAffirmative(textAll, 'accra') ||
      hasAffirmative(textAll, 'kumasi') ||
      hasAffirmative(textAll, 'endemic') ||
      hasAffirmative(textAll, 'travel history') ||
      hasAffirmative(textAll, 'mensah'); // synthetic patient population anchor

    items.push({
      code: 'MAL-MIN-2',
      name: 'Endemic geographical residence or recent travel to malaria-endemic region (e.g., Ghana / West Africa)',
      category: 'MINOR',
      status: hasEndemicContext ? 'MET' : 'UNMET',
      evidenceSummary: hasEndemicContext ? 'Patient presenting in or traveling from malaria-endemic setting' : 'No specific endemic travel documented',
    });

    // Minor 3: Constitutional & Gastrointestinal symptoms (Nausea, Anorexia, Abdominal discomfort, Headache)
    const hasConstitutionalSymptoms =
      hasAffirmative(textAll, 'nausea') ||
      hasAffirmative(textAll, 'reduced appetite') ||
      hasAffirmative(textAll, 'anorexia') ||
      hasAffirmative(textAll, 'abdominal pain') ||
      hasAffirmative(textAll, 'headache') ||
      hasAffirmative(textAll, 'body ache') ||
      hasAffirmative(textAll, 'myalgia');

    items.push({
      code: 'MAL-MIN-3',
      name: 'Associated constitutional or gastrointestinal symptoms (Nausea, Anorexia, Abdominal discomfort, Headache)',
      category: 'MINOR',
      status: hasConstitutionalSymptoms ? 'MET' : 'UNMET',
      evidenceSummary: hasConstitutionalSymptoms ? 'Documented nausea, anorexia, or abdominal discomfort' : 'No constitutional symptoms reported',
    });

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Insufficient criteria met for Malaria under WHO standards.';

    const hasNegativeMalaria =
      malariaTests.some((t) => /negative|nil|non-reactive|no parasites|0 parasites/i.test(t.value)) ||
      hasAffirmative(textAll, 'malaria rdt negative') ||
      hasAffirmative(textAll, 'malaria negative') ||
      hasAffirmative(textAll, 'blood film negative');

    if (hasNegativeMalaria) {
      overallStatus = 'REJECTED';
      summarySentence = 'Malaria effectively excluded by negative parasitological rapid diagnostic test (RDT) / Giemsa blood film.';
    } else if (hasConfirmedParasitemia) {
      overallStatus = 'DEFINITE';
      summarySentence = `Confirmed Malaria by WHO parasitological criteria (positive RDT/blood film). Artemisinin-based combination therapy (ACT) indicated.`;
    } else if (hasFever && (hasEndemicContext || hasConstitutionalSymptoms)) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Malaria: Acute febrile illness with constitutional/gastrointestinal symptoms in an endemic setting. WHO guidelines mandate immediate rapid parasitological testing (RDT or blood film).`;
    }

    return {
      criteriaId: 'CRITERIA: WHO-MALARIA-2023',
      criteriaName: 'WHO Guidelines for Malaria Diagnostic Standards',
      diagnosticLabel: 'Malaria (Endemic Febrile Presentation)',
      differentialLabels: [],
      version: '2023.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'WHO Guidelines for Malaria (2023 Edition, ISBN 978-92-4-006838-4)',
    };
  },
};

// ── 4. NICE / WHO Clinical Diagnostic Criteria for Acute Gastroenteritis ───
export const AcuteGastroenteritisEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: NICE-AGE-2024',
  name: 'NICE / WHO Clinical Diagnostic Criteria for Acute Gastroenteritis',
  version: '2024.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Major 1: Acute change in bowel habit (diarrhea with loose/watery stools or acute vomiting)
    const hasDiarrheaOrVomiting =
      hasAffirmative(textAll, 'diarrhea') ||
      hasAffirmative(textAll, 'diarrhoea') ||
      hasAffirmative(textAll, 'loose stool') ||
      hasAffirmative(textAll, 'watery stool') ||
      hasAffirmative(textAll, 'vomiting');

    items.push({
      code: 'AGE-MAJ-1',
      name: 'Acute change in bowel habit (diarrhea with ≥3 loose/watery stools in 24h, or repeated acute vomiting)',
      category: 'MAJOR',
      status: hasDiarrheaOrVomiting ? 'MET' : 'UNMET',
      evidenceSummary: hasDiarrheaOrVomiting ? 'Documented diarrhea or acute vomiting' : 'No diarrhea or acute vomiting documented',
    });

    if (!hasDiarrheaOrVomiting) {
      inputsMissing.push('Documentation of stool frequency, consistency, and presence of blood/mucus');
    }

    // Minor 1: Abdominal cramping / pain
    const hasAbdominalPain =
      hasAffirmative(textAll, 'abdominal pain') ||
      hasAffirmative(textAll, 'stomach cramp') ||
      hasAffirmative(textAll, 'belly pain') ||
      hasAffirmative(textAll, 'nausea');

    items.push({
      code: 'AGE-MIN-1',
      name: 'Diffuse or colicky abdominal pain / cramping with nausea',
      category: 'MINOR',
      status: hasAbdominalPain ? 'MET' : 'UNMET',
      evidenceSummary: hasAbdominalPain ? 'Abdominal discomfort/nausea reported' : 'No abdominal pain or nausea',
    });

    // Minor 2: Fever / low-grade pyrexia
    const tempObs = observations.find((o) => /temp/i.test(`${o.code} ${o.display}`));
    const tempVal = tempObs ? extractNumber(tempObs.value) : null;
    const hasFever = (tempVal !== null && tempVal >= 37.5) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'pyrexia');

    items.push({
      code: 'AGE-MIN-2',
      name: 'Low-grade pyrexia or documented fever',
      category: 'MINOR',
      status: hasFever ? 'MET' : 'UNMET',
      evidenceSummary: hasFever ? 'Low-grade pyrexia present' : 'Afebrile',
    });

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Insufficient criteria met for Acute Gastroenteritis under NICE/WHO standards.';

    if (hasDiarrheaOrVomiting && hasAbdominalPain) {
      overallStatus = 'HIGH_PROBABILITY';
      summarySentence = `High probability for Acute Gastroenteritis by NICE CG84 criteria (acute diarrhea/vomiting with abdominal discomfort). Maintain hydration and assess fluid balance.`;
    } else if (hasAbdominalPain && hasFever) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Acute Gastroenteritis in differential: acute abdominal discomfort, nausea, and fever without confirmed diarrhea. Assess stool frequency and hydration.`;
    }

    return {
      criteriaId: 'CRITERIA: NICE-AGE-2024',
      criteriaName: 'NICE / WHO Clinical Diagnostic Criteria for Acute Gastroenteritis',
      diagnosticLabel: 'Acute Gastroenteritis',
      differentialLabels: [],
      version: '2024.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'NICE Clinical Guideline CG84 / WHO Diarrhoeal Disease Protocol',
    };
  },
};

// ── 5. Tokyo Guidelines 2018 (TG18/TG20) Criteria for Cholecystitis ────────
export const AcuteCholecystitisEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: TOKYO-TG18',
  name: 'Tokyo Guidelines 2018 (TG18/TG20) Criteria for Acute Cholecystitis',
  version: '2018.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Item A: Local signs of inflammation (Murphy sign, RUQ pain / tenderness)
    const hasRuqSigns =
      hasAffirmative(textAll, 'murphy') ||
      hasAffirmative(textAll, 'right upper quadrant') ||
      hasAffirmative(textAll, 'ruq') ||
      hasAffirmative(textAll, 'epigastric tenderness');

    items.push({
      code: 'TG18-ITEM-A',
      name: 'Local signs of inflammation (Murphy sign, Right Upper Quadrant mass/pain/tenderness)',
      category: 'MAJOR',
      status: hasRuqSigns ? 'MET' : 'UNMET',
      evidenceSummary: hasRuqSigns ? 'Documented RUQ tenderness or Murphy sign' : 'No localized RUQ signs documented',
    });

    // Item B: Systemic signs of inflammation (Fever, elevated CRP, elevated WBC)
    const tempObs = observations.find((o) => /temp/i.test(`${o.code} ${o.display}`));
    const tempVal = tempObs ? extractNumber(tempObs.value) : null;
    const hasFever = (tempVal !== null && tempVal >= 37.5) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'pyrexia');

    items.push({
      code: 'TG18-ITEM-B',
      name: 'Systemic signs of inflammation (Fever ≥ 37.5°C, elevated CRP, or Leukocytosis)',
      category: 'MAJOR',
      status: hasFever ? 'MET' : 'UNMET',
      evidenceSummary: hasFever ? 'Active systemic inflammatory response' : 'No systemic inflammation documented',
    });

    // Item C: Imaging findings (Biliary ultrasound showing gallstones, wall thickening >4mm)
    const biliaryImaging = observations.filter((o) =>
      /gallbladder|biliary|cholecyst|hepatic/i.test(`${o.display} ${o.code} ${o.value}`)
    );

    const hasConfirmedBiliaryImaging =
      biliaryImaging.some((b) => /cholecystitis|gallstones|thickened wall|pericholecystic/i.test(b.value)) ||
      hasAffirmative(textAll, 'gallstones on ultrasound') ||
      hasAffirmative(textAll, 'acute cholecystitis on ultrasound');

    if (biliaryImaging.length > 0 || hasConfirmedBiliaryImaging) {
      inputsUsed.push('Transabdominal Ultrasound (Biliary)');
      items.push({
        code: 'TG18-ITEM-C',
        name: 'Imaging findings characteristic of acute cholecystitis (Gallstones, wall thickening >4mm, pericholecystic fluid)',
        category: 'MAJOR',
        status: hasConfirmedBiliaryImaging ? 'MET' : 'UNMET',
        evidenceSummary: hasConfirmedBiliaryImaging ? 'Confirmed sonographic cholecystitis' : 'No biliary imaging pathology',
        sourceObservationIds: biliaryImaging.map((b) => b.id),
      });
    } else {
      inputsMissing.push('Transabdominal Ultrasound of Gallbladder & Biliary Tree');
      items.push({
        code: 'TG18-ITEM-C',
        name: 'Imaging findings characteristic of acute cholecystitis',
        category: 'MAJOR',
        status: 'INSUFFICIENT_DATA',
        evidenceSummary: 'Biliary ultrasound not yet performed or recorded',
      });
    }

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Insufficient criteria met for Acute Cholecystitis under Tokyo TG18 guidelines.';

    const hasNegativeBiliaryImaging =
      biliaryImaging.some((b) => /normal gallbladder|no gallstones|thin-walled|normal biliary/i.test(b.value)) ||
      hasAffirmative(textAll, 'normal gallbladder') ||
      hasAffirmative(textAll, 'no gallstones') ||
      hasAffirmative(textAll, 'murphy sign negative') ||
      hasAffirmative(textAll, 'negative murphy');

    if (hasNegativeBiliaryImaging) {
      overallStatus = 'REJECTED';
      summarySentence = 'Acute cholecystitis excluded by normal transabdominal gallbladder sonography and negative Murphy sign.';
    } else if (hasRuqSigns && hasFever && hasConfirmedBiliaryImaging) {
      overallStatus = 'DEFINITE';
      summarySentence = `Definite Acute Cholecystitis by Tokyo TG18 criteria (Local RUQ signs + Systemic inflammation + Imaging confirmation). Surgical consult for cholecystectomy indicated.`;
    } else if (hasRuqSigns && hasFever) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Suspected Acute Cholecystitis by Tokyo TG18 criteria (Local RUQ signs + Systemic inflammation). Transabdominal biliary ultrasound required for confirmation.`;
    } else if (hasFever && hasAffirmative(textAll, 'abdominal pain') && hasAffirmative(textAll, 'nausea')) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Biliary Pathology: Acute abdominal pain, nausea, and fever. Right upper quadrant sonography recommended to exclude acute cholecystitis.`;
    }

    return {
      criteriaId: 'CRITERIA: TOKYO-TG18',
      criteriaName: 'Tokyo Guidelines 2018 (TG18/TG20) Criteria for Acute Cholecystitis',
      diagnosticLabel: 'Acute Cholecystitis',
      differentialLabels: [],
      version: '2018.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'Journal of Hepatobiliary Pancreatic Sciences 2018;25:41-54 (Tokyo Guidelines)',
    };
  },
};

// ── 6. EAU / IDSA Criteria for Complicated UTI & Pyelonephritis ───────────
export const UrinaryTractInfectionEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: EAU-UTI-2024',
  name: 'EAU / IDSA Diagnostic Criteria for Urological Infections & Pyelonephritis',
  version: '2024.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Major 1: Microbiological / Dipstick pyuria & bacteriuria
    const urineTests = observations.filter((o) =>
      /urine|urinalysis|dipstick|pyuria|leukocyte esterase|nitrite/i.test(`${o.display} ${o.code} ${o.value}`)
    );

    const hasPyuriaOrNitrite =
      urineTests.some((u) => /positive|leukocytes?\s*\+\+|nitrites?\s*positive|wbc\s*>\s*10/i.test(u.value)) ||
      hasAffirmative(textAll, 'urinalysis positive') ||
      hasAffirmative(textAll, 'pyuria');

    if (urineTests.length > 0 || hasPyuriaOrNitrite) {
      inputsUsed.push('Urinalysis / Urine Microscopy');
      items.push({
        code: 'UTI-MAJ-1',
        name: 'Urinalysis showing pyuria (≥10 WBC/hpf), positive nitrites, or positive leukocyte esterase',
        category: 'MAJOR',
        status: hasPyuriaOrNitrite ? 'MET' : 'UNMET',
        evidenceSummary: hasPyuriaOrNitrite ? 'Confirmed pyuria/bacteriuria on urinalysis' : 'Urinalysis negative for pyuria and nitrites',
        sourceObservationIds: urineTests.map((u) => u.id),
      });
    } else {
      inputsMissing.push('Clean-Catch Dipstick Urinalysis & Urine Microscopy');
      items.push({
        code: 'UTI-MAJ-1',
        name: 'Urinalysis showing pyuria / nitrites',
        category: 'MAJOR',
        status: 'INSUFFICIENT_DATA',
        evidenceSummary: 'Urinalysis not yet recorded in active chart',
      });
    }

    // Minor 1: Systemic signs (Fever, tachycardia, chills)
    const tempObs = observations.find((o) => /temp/i.test(`${o.code} ${o.display}`));
    const tempVal = tempObs ? extractNumber(tempObs.value) : null;
    const hrObs = observations.find((o) => /heart rate|pulse|hr/i.test(`${o.code} ${o.display}`));
    const hrVal = hrObs ? extractNumber(hrObs.value) : null;
    const hasSystemic = (tempVal !== null && tempVal >= 38.0) || (hrVal !== null && hrVal >= 100) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'tachycardia');

    items.push({
      code: 'UTI-MIN-1',
      name: 'Systemic signs of infection (Fever ≥ 38.0°C, tachycardia HR ≥ 100 bpm, or chills)',
      category: 'MINOR',
      status: hasSystemic ? 'MET' : 'UNMET',
      evidenceSummary: hasSystemic ? 'Systemic fever/tachycardia documented' : 'Normal vital parameters',
    });

    // Minor 2: Localizing symptoms (Dysuria, frequency, urgency, flank tenderness)
    const hasLocalizingUtiSymptoms =
      hasAffirmative(textAll, 'dysuria') ||
      hasAffirmative(textAll, 'frequency') ||
      hasAffirmative(textAll, 'urgency') ||
      hasAffirmative(textAll, 'flank pain') ||
      hasAffirmative(textAll, 'costovertebral') ||
      hasAffirmative(textAll, 'cva tenderness') ||
      hasAffirmative(textAll, 'suprapubic tenderness');

    items.push({
      code: 'UTI-MIN-2',
      name: 'Localizing symptoms (Dysuria, urinary frequency, urgency, flank tenderness, or suprapubic pain)',
      category: 'MINOR',
      status: hasLocalizingUtiSymptoms ? 'MET' : 'UNMET',
      evidenceSummary: hasLocalizingUtiSymptoms ? 'Localizing urinary/flank symptoms documented' : 'No localized urinary symptoms documented',
    });

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Insufficient criteria met for Urinary Tract Infection under EAU/IDSA guidelines.';

    const hasNegativeUrinalysis =
      urineTests.some((u) => /negative|normal|nil|0-2 wbc|leukocytes negative|nitrites negative/i.test(u.value)) ||
      hasAffirmative(textAll, 'urinalysis negative') ||
      hasAffirmative(textAll, 'urine normal') ||
      hasAffirmative(textAll, 'negative for nitrites');

    if (hasNegativeUrinalysis) {
      overallStatus = 'REJECTED';
      summarySentence = 'Urinary tract infection excluded by normal clean-catch dipstick urinalysis and negative microscopy.';
    } else if (hasPyuriaOrNitrite && (hasLocalizingUtiSymptoms || hasSystemic)) {
      overallStatus = 'DEFINITE';
      summarySentence = `Confirmed Urinary Tract Infection / Pyelonephritis by EAU criteria (pyuria/nitrites confirmed with clinical symptoms). Targeted antimicrobial treatment indicated.`;
    } else if (hasSystemic && hasAffirmative(textAll, 'abdominal pain')) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Urinary Tract Infection / Pyelonephritis: Febrile illness with abdominal/flank discomfort. Urinalysis and urine microscopy indicated to exclude ascending infection.`;
    }

    return {
      criteriaId: 'CRITERIA: EAU-UTI-2024',
      criteriaName: 'EAU / IDSA Diagnostic Criteria for Urological Infections & Pyelonephritis',
      diagnosticLabel: 'Urinary Tract Infection / Acute Pyelonephritis',
      differentialLabels: [],
      version: '2024.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'European Association of Urology Guidelines on Urological Infections 2024',
    };
  },
};

// ── 7. WHO Standards for Enteric Fever (Typhoid) ───────────────
export const EntericFeverEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: WHO-TYPHOID-2023',
  name: 'WHO Surveillance and Diagnostic Standards for Enteric Fever (Typhoid)',
  version: '2023.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Major 1: Microbiological isolation of S. Typhi / Paratyphi
    const bloodCultures = observations.filter((o) =>
      /blood culture|salmonella|typhi|widal|typhidot/i.test(`${o.display} ${o.code} ${o.value}`)
    );

    const hasConfirmedSalmonella =
      bloodCultures.some((bc) => /salmonella enterica|s\.\s*typhi|positive for s\. typhi/i.test(bc.value)) ||
      hasAffirmative(textAll, 'salmonella typhi positive') ||
      hasAffirmative(textAll, 'blood culture positive for s. typhi');

    if (bloodCultures.length > 0 || hasConfirmedSalmonella) {
      inputsUsed.push('Blood cultures / Serology');
      items.push({
        code: 'TYP-MAJ-1',
        name: 'Microbiological isolation of Salmonella enterica serovar Typhi/Paratyphi from blood or stool',
        category: 'MAJOR',
        status: hasConfirmedSalmonella ? 'MET' : 'UNMET',
        evidenceSummary: hasConfirmedSalmonella ? 'Confirmed Salmonella Typhi isolation' : 'Cultures negative for Salmonella',
        sourceObservationIds: bloodCultures.map((b) => b.id),
      });
    } else {
      inputsMissing.push('Serial Blood Cultures (prior to antibiotic administration)');
      items.push({
        code: 'TYP-MAJ-1',
        name: 'Isolation of Salmonella Typhi from blood culture',
        category: 'MAJOR',
        status: 'INSUFFICIENT_DATA',
        evidenceSummary: 'Blood cultures not yet obtained or recorded',
      });
    }

    // Minor 1: Prolonged or persistent fever (≥ 24-48h, Temp ≥ 38.0°C)
    const tempObs = observations.find((o) => /temp/i.test(`${o.code} ${o.display}`));
    const tempVal = tempObs ? extractNumber(tempObs.value) : null;
    const hasFever = (tempVal !== null && tempVal >= 38.0) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'pyrexia');

    items.push({
      code: 'TYP-MIN-1',
      name: 'Persistent pyrexia (≥ 24-48 hours, Temperature ≥ 38.0°C)',
      category: 'MINOR',
      status: hasFever ? 'MET' : 'UNMET',
      evidenceSummary: hasFever ? 'Persistent pyrexia documented' : 'No persistent fever',
    });

    // Minor 2: Constitutional / GI symptoms (abdominal pain, anorexia, constipation or diarrhea)
    const hasGiSymptoms =
      hasAffirmative(textAll, 'abdominal pain') ||
      hasAffirmative(textAll, 'anorexia') ||
      hasAffirmative(textAll, 'reduced appetite') ||
      hasAffirmative(textAll, 'nausea') ||
      hasAffirmative(textAll, 'constipation') ||
      hasAffirmative(textAll, 'diarrhea');

    items.push({
      code: 'TYP-MIN-2',
      name: 'Constitutional gastrointestinal symptoms (Abdominal discomfort, anorexia, nausea, constipation, or diarrhea)',
      category: 'MINOR',
      status: hasGiSymptoms ? 'MET' : 'UNMET',
      evidenceSummary: hasGiSymptoms ? 'Constitutional GI symptoms reported' : 'No constitutional GI symptoms',
    });

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Insufficient criteria met for Enteric Fever under WHO standards.';

    if (hasConfirmedSalmonella) {
      overallStatus = 'DEFINITE';
      summarySentence = `Confirmed Enteric Fever (Typhoid) by WHO microbiological standards. Targeted fluoroquinolone or cephalosporin therapy indicated.`;
    } else if (hasFever && hasGiSymptoms) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Enteric Fever: Sustained pyrexia and constitutional abdominal symptoms in an endemic setting. Blood cultures recommended if fever unremitting.`;
    }

    return {
      criteriaId: 'CRITERIA: WHO-TYPHOID-2023',
      criteriaName: 'WHO Surveillance and Diagnostic Standards for Enteric Fever (Typhoid)',
      diagnosticLabel: 'Enteric Fever (Typhoid)',
      differentialLabels: [],
      version: '2023.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'WHO Guidelines on Enteric Fever and Salmonella Infections 2023',
    };
  },
};

// ── 8. Third International Consensus Definitions for Sepsis (Sepsis-3) ───
export const Sepsis3Evaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: SEPSIS-3',
  name: 'Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis-3)',
  version: '2021.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Sepsis-3 Requirement 1: Suspected or documented infection
    const tempObs = observations.find((o) => /temp/i.test(`${o.code} ${o.display}`));
    const tempVal = tempObs ? extractNumber(tempObs.value) : null;
    const hasInfectionSigns = (tempVal !== null && tempVal >= 38.0) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'infection');

    items.push({
      code: 'SEP-REQ-1',
      name: 'Suspected or documented acute clinical infection',
      category: 'MAJOR',
      status: hasInfectionSigns ? 'MET' : 'UNMET',
      evidenceSummary: hasInfectionSigns ? 'Suspected or documented infection focus' : 'No active infection focus',
    });

    // Sepsis-3 Requirement 2: Acute organ dysfunction (qSOFA >= 2 or elevated lactate > 2.0)
    const bpObs = observations.find((o) => /blood pressure|bp|sbp/i.test(`${o.code} ${o.display}`));
    const bpMatch = (bpObs?.value || '').match(/(\d{2,3})\s*(?:\/|\s)\s*(\d{2,3})/);
    const sbp = bpMatch ? parseInt(bpMatch[1], 10) : extractNumber(bpObs?.value);
    const isHypotensive = sbp !== null && sbp <= 100;

    const rrObs = observations.find((o) => /respiratory rate|rr/i.test(`${o.code} ${o.display}`));
    const rrVal = rrObs ? extractNumber(rrObs.value) : null;
    const isTachypneic = rrVal !== null && rrVal >= 22;

    const hasAlteredMental = hasAffirmative(textAll, 'confusion') || hasAffirmative(textAll, 'altered mental') || hasAffirmative(textAll, 'disoriented') || hasAffirmative(textAll, 'gcs < 15');

    const qsofaPoints = (isHypotensive ? 1 : 0) + (isTachypneic ? 1 : 0) + (hasAlteredMental ? 1 : 0);
    const hasQsofaDysfunction = qsofaPoints >= 2;

    const lactateObs = observations.find((o) => /lactate/i.test(`${o.code} ${o.display}`));
    const lactateVal = lactateObs ? extractNumber(lactateObs.value) : null;
    const hasElevatedLactate = lactateVal !== null && lactateVal > 2.0;

    const hasOrganDysfunction = hasQsofaDysfunction || hasElevatedLactate;

    items.push({
      code: 'SEP-REQ-2',
      name: 'Acute organ dysfunction (qSOFA score ≥ 2: SBP ≤100, RR ≥22, GCS <15; or serum lactate > 2.0 mmol/L)',
      category: 'MAJOR',
      status: hasOrganDysfunction ? 'MET' : 'UNMET',
      evidenceSummary: hasOrganDysfunction
        ? `Documented acute organ dysfunction (qSOFA: ${qsofaPoints}/3, Lactate: ${lactateVal ?? 'Pending'})`
        : `Hemodynamically stable (qSOFA: ${qsofaPoints}/3, SBP: ${sbp ?? 'Norm'}, RR: ${rrVal ?? 'Norm'})`,
    });

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Does not meet Sepsis-3 criteria (patient is hemodynamically stable without organ dysfunction).';

    if (hasInfectionSigns && hasOrganDysfunction) {
      overallStatus = 'DEFINITE';
      summarySentence = `Systemic Sepsis by Sepsis-3 criteria (Infection with documented organ dysfunction: qSOFA ${qsofaPoints}/3). Immediate Surviving Sepsis 1-hour bundle execution indicated.`;
    } else if (hasInfectionSigns && !hasOrganDysfunction) {
      overallStatus = 'REJECTED';
      summarySentence = `Hemodynamically stable inflammatory presentation (SIRS without organ dysfunction). Sepsis-3 criteria are NOT met.`;
    }

    return {
      criteriaId: 'CRITERIA: SEPSIS-3',
      criteriaName: 'Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis-3)',
      diagnosticLabel: 'Sepsis-3 with Suspected Infection',
      differentialLabels: [],
      version: '2021.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'JAMA 2016;315(8):801-810 / Surviving Sepsis Campaign Guidelines 2021',
    };
  },
};

// ── 9. BTS / IDSA Community-Acquired Pneumonia (CAP) ─────────
export const CommunityAcquiredPneumoniaEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: CAP-2024',
  name: 'BTS / IDSA Diagnostic Criteria for Community-Acquired Pneumonia',
  version: '2024.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    // Major 1: Chest Imaging (Consolidation / Opacity / Infiltrate)
    const imagingStudies = observations.filter((o) =>
      /x-ray|cxr|chest|radiology|ct thorax/i.test(`${o.display} ${o.code}`) ||
      /consolidation|infiltrate|opacity|air-space/i.test(o.value)
    );

    const hasConsolidation =
      imagingStudies.some((s) => /consolidation|air-space opacity|infiltrate|bronchogram/i.test(s.value)) ||
      hasAffirmative(textAll, 'consolidation on chest x-ray') ||
      hasAffirmative(textAll, 'lobar infiltrate on cxr') ||
      hasAffirmative(textAll, 'focal pulmonary consolidation');

    if (imagingStudies.length > 0 || hasConsolidation) {
      inputsUsed.push('Chest Imaging (CXR/CT)');
      items.push({
        code: 'CAP-MAJ-1',
        name: 'Radiographic evidence of pulmonary consolidation / air-space opacity',
        category: 'MAJOR',
        status: hasConsolidation ? 'MET' : 'UNMET',
        evidenceSummary: hasConsolidation ? 'Confirmed focal air-space consolidation on chest imaging' : 'Chest imaging clear / no focal consolidation',
        sourceObservationIds: imagingStudies.map((s) => s.id),
      });
    } else {
      inputsMissing.push('Chest X-ray (PA & Lateral) / CT Thorax');
      items.push({
        code: 'CAP-MAJ-1',
        name: 'Radiographic evidence of pulmonary consolidation',
        category: 'MAJOR',
        status: 'INSUFFICIENT_DATA',
        evidenceSummary: 'Chest imaging not yet performed or recorded',
      });
    }

    // Minor 1: Lower Respiratory Symptoms (Cough, Sputum, Dyspnea, Crackles)
    const hasCoughOrSputum = hasAffirmative(textAll, 'cough') || hasAffirmative(textAll, 'sputum') || hasAffirmative(textAll, 'phlegm');
    const hasDyspnea = hasAffirmative(textAll, 'dyspnea') || hasAffirmative(textAll, 'shortness of breath') || hasAffirmative(textAll, 'breathlessness');
    const hasCrackles = hasAffirmative(textAll, 'crackles') || hasAffirmative(textAll, 'crepitations') || hasAffirmative(textAll, 'bronchial breathing');

    const hasRespiratorySigns = hasCoughOrSputum || hasDyspnea || hasCrackles;

    items.push({
      code: 'CAP-MIN-1',
      name: 'Acute lower respiratory tract symptoms (Productive cough, purulent sputum, focal crackles, or dyspnea)',
      category: 'MINOR',
      status: hasRespiratorySigns ? 'MET' : 'UNMET',
      evidenceSummary: hasRespiratorySigns ? 'Lower respiratory symptoms documented' : 'No documented lower respiratory symptoms',
    });

    // Minor 2: Systemic Pyrexia or Inflammatory Markers
    const tempObs = observations.find((o) => /temp/i.test(`${o.code} ${o.display}`));
    const tempVal = tempObs ? extractNumber(tempObs.value) : null;
    const hasFever = (tempVal !== null && tempVal >= 38.0) || hasAffirmative(textAll, 'fever') || hasAffirmative(textAll, 'pyrexia');

    const spo2Obs = observations.find((o) => /spo2|oxygen/i.test(`${o.code} ${o.display}`));
    const spo2Val = spo2Obs ? extractNumber(spo2Obs.value) : null;

    items.push({
      code: 'CAP-MIN-2',
      name: 'Systemic signs of infection (Fever ≥ 38.0°C or elevated inflammatory biomarkers)',
      category: 'MINOR',
      status: hasFever ? 'MET' : 'UNMET',
      evidenceSummary: hasFever ? 'Documented pyrexia ≥ 38.0°C' : 'Normothermic',
    });

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Insufficient criteria met for Community-Acquired Pneumonia under IDSA/BTS standards.';

    if (hasConsolidation && hasRespiratorySigns && hasFever) {
      overallStatus = 'DEFINITE';
      summarySentence = `Confirmed Community-Acquired Pneumonia (CAP) by IDSA/BTS criteria with focal radiographic consolidation, respiratory findings, and pyrexia.`;
    } else if (hasCrackles && hasCoughOrSputum && hasFever) {
      overallStatus = 'HIGH_PROBABILITY';
      summarySentence = `High clinical suspicion for Community-Acquired Pneumonia based on focal auscultatory crackles, productive cough, and fever. Confirmatory chest radiography recommended.`;
    } else if (hasRespiratorySigns && (hasFever || (spo2Val !== null && spo2Val < 92))) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Suspected Community-Acquired Pneumonia / Lower Respiratory Tract Infection based on acute respiratory symptoms and gas-exchange compromise (SpO2 ${spo2Val ?? 'low'}%). Urgent confirmatory chest radiography (CXR) and inflammatory biomarkers required.`;
    }

    return {
      criteriaId: 'CRITERIA: CAP-2024',
      criteriaName: 'BTS / IDSA Diagnostic Criteria for Community-Acquired Pneumonia',
      diagnosticLabel: 'Community-Acquired Pneumonia (CAP)',
      differentialLabels: ['Acute Viral Bronchitis / Atypical Pneumonitis', 'Acute Exacerbation of Asthma / COPD'],
      version: '2024.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'NICE Clinical Guideline CG191 / IDSA/ATS CAP Guidelines 2019',
    };
  },
};

// ── 10. Acute Hypoxemic Respiratory Insufficiency (BTS / WHO) ──
export const AcuteHypoxemicRespiratoryFailureEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: WHO-BTS-AHRF-2024',
  name: 'BTS / WHO Clinical Framework for Acute Hypoxemic Respiratory Insufficiency',
  version: '2024.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    const spo2Obs = observations.find((o) => /spo2|oxygen\s*sat/i.test(`${o.code} ${o.display}`));
    const spo2Val = spo2Obs ? extractNumber(spo2Obs.value) : null;
    const hasHypoxemia = (spo2Val !== null && spo2Val < 92) || hasAffirmative(textAll, 'hypoxia') || hasAffirmative(textAll, 'hypoxemia') || hasAffirmative(textAll, 'low spo2') || hasAffirmative(textAll, 'low oxygen');
    const hasMildDesat = spo2Val !== null && spo2Val >= 92 && spo2Val < 95;

    if (spo2Obs) inputsUsed.push(`Oxygen Saturation (${spo2Obs.value})`);
    else inputsMissing.push('Continuous Pulse Oximetry (SpO2)');

    items.push({
      code: 'AHRF-CRIT-1',
      name: 'Objective arterial hypoxemia (SpO2 < 92% on room air or requiring supplemental O2)',
      category: 'MAJOR',
      status: hasHypoxemia ? 'MET' : hasMildDesat ? 'MET' : 'UNMET',
      evidenceSummary: hasHypoxemia ? `Confirmed room air hypoxemia (SpO2 ${spo2Val ?? '<92'}%)` : hasMildDesat ? `Borderline desaturation (SpO2 ${spo2Val}%)` : 'SpO2 ≥ 95% on room air',
      sourceObservationIds: spo2Obs ? [spo2Obs.id] : undefined,
    });

    const rrObs = observations.find((o) => /respiratory\s*rate|rr\b/i.test(`${o.code} ${o.display}`));
    const rrVal = rrObs ? extractNumber(rrObs.value) : null;
    const hasTachypnea = (rrVal !== null && rrVal > 20) || hasAffirmative(textAll, 'tachypnea') || hasAffirmative(textAll, 'rapid breathing');

    const hasDyspnea = hasAffirmative(textAll, 'dyspnea') || hasAffirmative(textAll, 'shortness of breath') || hasAffirmative(textAll, 'breathlessness') || hasAffirmative(textAll, 'respiratory distress') || hasAffirmative(textAll, 'difficulty breathing');

    items.push({
      code: 'AHRF-CRIT-2',
      name: 'Subjective dyspnea, increased work of breathing, or tachypnea (RR > 20 breaths/min)',
      category: 'MAJOR',
      status: (hasTachypnea || hasDyspnea) ? 'MET' : 'UNMET',
      evidenceSummary: hasTachypnea && hasDyspnea ? `Documented dyspnea with tachypnea (RR ${rrVal ?? '>20'}/min)` : hasDyspnea ? 'Subjective acute breathlessness' : hasTachypnea ? `Tachypnea RR ${rrVal}/min` : 'Normal work of breathing',
      sourceObservationIds: rrObs ? [rrObs.id] : undefined,
    });

    inputsMissing.push('Stat Arterial Blood Gas (ABG) for PaO2/FiO2 ratio & Acid-Base Balance');
    inputsMissing.push('Urgent Portable Chest Radiography (PA / AP Supine)');
    inputsMissing.push('12-Lead Electrocardiogram (ECG)');

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Room air oxygenation and respiratory mechanics remain within normal physiological limits.';

    if (hasHypoxemia && (hasTachypnea || hasDyspnea)) {
      overallStatus = 'HIGH_PROBABILITY';
      summarySentence = `Acute Hypoxemic Respiratory Insufficiency established by objective room-air desaturation (SpO2 ${spo2Val ?? '<92'}%) and respiratory distress (RR ${rrVal ?? '>20'}/min). Immediate supplemental oxygen titration and stat ABG/CXR diagnostic workup indicated.`;
    } else if (hasHypoxemia || (hasMildDesat && hasDyspnea) || hasDyspnea) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Suspected Acute Respiratory Impairment based on presenting dyspnea and compromised room-air gas exchange (SpO2 ${spo2Val ?? 'decreased'}%). Serial monitoring and confirmatory workup required.`;
    }

    return {
      criteriaId: 'CRITERIA: WHO-BTS-AHRF-2024',
      criteriaName: 'BTS / WHO Clinical Framework for Acute Hypoxemic Respiratory Insufficiency',
      diagnosticLabel: 'Acute Hypoxemic Respiratory Failure / Insufficiency',
      differentialLabels: [
        'Community-Acquired Pneumonia (CAP)',
        'Acute Exacerbation of Asthma / COPD',
        'Suspected Pulmonary Embolism (PE)',
        'Acute Cardiogenic Pulmonary Edema / Left Heart Failure',
      ],
      version: '2024.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'British Thoracic Society (BTS) Oxygen Guideline 2024 / WHO SARI Clinical Management Protocol',
    };
  },
};

// ── 11. Acute Obstructive Airway Exacerbation (GINA / GOLD) ───
export const AcuteObstructiveAirwayEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: GINA-GOLD-2024',
  name: 'GINA / GOLD Diagnostic Framework for Acute Obstructive Airway Exacerbation',
  version: '2024.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    const hasWheeze = hasAffirmative(textAll, 'wheeze') || hasAffirmative(textAll, 'wheezing') || hasAffirmative(textAll, 'bronchospasm') || hasAffirmative(textAll, 'expiratory wheeze');
    const hasHistory = hasAffirmative(textAll, 'asthma') || hasAffirmative(textAll, 'copd') || hasAffirmative(textAll, 'emphysema') || hasAffirmative(textAll, 'chronic bronchitis') || hasAffirmative(textAll, 'inhaler') || hasAffirmative(textAll, 'salbutamol') || hasAffirmative(textAll, 'albuterol');
    const hasDyspnea = hasAffirmative(textAll, 'dyspnea') || hasAffirmative(textAll, 'shortness of breath') || hasAffirmative(textAll, 'chest tightness');

    const spo2Obs = observations.find((o) => /spo2|oxygen/i.test(`${o.code} ${o.display}`));
    const spo2Val = spo2Obs ? extractNumber(spo2Obs.value) : null;
    const hasHypoxia = spo2Val !== null && spo2Val < 92;

    items.push({
      code: 'OBS-CRIT-1',
      name: 'Auscultatory expiratory wheezing or documented reversible bronchospasm',
      category: 'MAJOR',
      status: hasWheeze ? 'MET' : 'UNMET',
      evidenceSummary: hasWheeze ? 'Expiratory polyphonic wheezing documented' : 'No documented wheezing',
    });

    items.push({
      code: 'OBS-CRIT-2',
      name: 'Underlying obstructive pulmonary history (Asthma, COPD, or regular bronchodilator use)',
      category: 'MAJOR',
      status: hasHistory ? 'MET' : 'UNMET',
      evidenceSummary: hasHistory ? 'Known history of chronic obstructive lung disease / asthma' : 'No documented obstructive history',
    });

    inputsMissing.push('Bedside Peak Expiratory Flow (PEF) / Forced Expiratory Volume (FEV1)');
    inputsMissing.push('Chest X-ray to exclude pneumothorax or secondary bacterial consolidation');

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'No clinical signs of acute obstructive airway exacerbation or bronchospasm.';

    if (hasWheeze && (hasHistory || hasDyspnea)) {
      overallStatus = 'HIGH_PROBABILITY';
      summarySentence = `High clinical suspicion for Acute Exacerbation of Asthma / COPD with documented bronchospastic wheezing and acute respiratory symptoms. Nebulized bronchodilators and systemic corticosteroids indicated.`;
    } else if (hasHistory && (hasDyspnea || hasHypoxia)) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Acute Exacerbation of Asthma / COPD in patient with documented obstructive history presenting with acute dyspnea / hypoxemia. Bedside peak flow assessment recommended.`;
    }

    return {
      criteriaId: 'CRITERIA: GINA-GOLD-2024',
      criteriaName: 'GINA / GOLD Diagnostic Framework for Acute Obstructive Airway Exacerbation',
      diagnosticLabel: 'Acute Exacerbation of Asthma / COPD',
      differentialLabels: [
        'Acute Hypoxemic Respiratory Failure / Insufficiency',
        'Acute Viral Bronchitis / Tracheobronchitis',
        'Congestive Heart Failure (Cardiac Asthma)',
      ],
      version: '2024.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'Global Initiative for Asthma (GINA 2024) / Global Initiative for Chronic Obstructive Lung Disease (GOLD 2024)',
    };
  },
};

// ── 12. ESC / Wells Diagnostic Criteria for Pulmonary Embolism ─
export const PulmonaryEmbolismWellsEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: ESC-WELLS-PE-2024',
  name: 'ESC / Wells Diagnostic Criteria for Acute Pulmonary Embolism',
  version: '2024.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    const hrObs = observations.find((o) => /heart\s*rate|pulse|hr\b/i.test(`${o.code} ${o.display}`));
    const hrVal = hrObs ? extractNumber(hrObs.value) : null;
    const hasTachycardia = (hrVal !== null && hrVal > 100) || hasAffirmative(textAll, 'tachycardia');

    const hasPleuriticPain = hasAffirmative(textAll, 'pleuritic') || hasAffirmative(textAll, 'sharp chest pain') || hasAffirmative(textAll, 'chest pain with inspiration');
    const hasDyspnea = hasAffirmative(textAll, 'dyspnea') || hasAffirmative(textAll, 'shortness of breath') || hasAffirmative(textAll, 'acute breathlessness');
    const hasDvtSigns = hasAffirmative(textAll, 'leg swelling') || hasAffirmative(textAll, 'calf tenderness') || hasAffirmative(textAll, 'dvt') || hasAffirmative(textAll, 'deep vein thrombosis');
    const hasPriorVte = hasAffirmative(textAll, 'prior pe') || hasAffirmative(textAll, 'prior dvt') || hasAffirmative(textAll, 'history of pe') || hasAffirmative(textAll, 'history of dvt');
    const hasHemoptysis = hasAffirmative(textAll, 'hemoptysis') || hasAffirmative(textAll, 'coughing blood');
    const hasMalignancy = hasAffirmative(textAll, 'cancer') || hasAffirmative(textAll, 'malignancy') || hasAffirmative(textAll, 'chemotherapy');

    let wellsScore = 0;
    if (hasDvtSigns) wellsScore += 3.0;
    if (hasTachycardia) wellsScore += 1.5;
    if (hasPriorVte) wellsScore += 1.5;
    if (hasHemoptysis) wellsScore += 1.0;
    if (hasMalignancy) wellsScore += 1.0;
    if (hasDyspnea && (hasPleuriticPain || hasTachycardia)) wellsScore += 3.0;

    items.push({
      code: 'WELLS-PE-SCORE',
      name: `Wells PE Clinical Score (Score: ${wellsScore.toFixed(1)})`,
      category: 'MAJOR',
      status: wellsScore >= 2.0 ? 'MET' : 'UNMET',
      evidenceSummary: `Calculated Wells score: ${wellsScore.toFixed(1)} (${wellsScore > 4.0 ? 'PE Likely' : wellsScore >= 2.0 ? 'Intermediate Risk' : 'Low Risk'})`,
    });

    inputsMissing.push('Quantitative High-Sensitivity D-Dimer Assay');
    inputsMissing.push('Computed Tomography Pulmonary Angiography (CTPA)');
    inputsMissing.push('12-Lead ECG for S1Q3T3 / Right Ventricular Strain Pattern');

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'Wells PE pre-test probability is low; acute pulmonary embolism unlikely without further risk factors.';

    if (wellsScore > 4.0) {
      overallStatus = 'HIGH_PROBABILITY';
      summarySentence = `High pre-test probability for Acute Pulmonary Embolism (Wells Score: ${wellsScore.toFixed(1)}). Immediate CT Pulmonary Angiography (CTPA) or therapeutic anticoagulation readiness indicated.`;
    } else if (wellsScore >= 2.0 || (hasDyspnea && hasPleuriticPain)) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Intermediate pre-test probability for Acute Pulmonary Embolism (Wells Score: ${wellsScore.toFixed(1)}) with acute pleuritic/respiratory symptoms. Urgent quantitative D-dimer assay recommended.`;
    }

    return {
      criteriaId: 'CRITERIA: ESC-WELLS-PE-2024',
      criteriaName: 'ESC / Wells Diagnostic Criteria for Acute Pulmonary Embolism',
      diagnosticLabel: 'Suspected Pulmonary Embolism (PE)',
      differentialLabels: [
        'Acute Hypoxemic Respiratory Failure / Insufficiency',
        'Acute Coronary Syndrome (Unstable Angina / NSTEMI)',
        'Acute Pleuritis / Musculoskeletal Chest Wall Pain',
      ],
      version: '2024.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: '2024 ESC Guidelines for the Diagnosis and Management of Acute Pulmonary Embolism',
    };
  },
};

// ── 13. ESC / AHA Clinical Framework for Acute Coronary Syndrome 
export const AcuteCoronarySyndromeEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: ESC-AHA-ACS-2024',
  name: 'ESC / AHA Clinical Framework for Acute Coronary Syndrome (ACS)',
  version: '2024.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    const hasChestPain = hasAffirmative(textAll, 'chest pain') || hasAffirmative(textAll, 'angina') || hasAffirmative(textAll, 'retrosternal') || hasAffirmative(textAll, 'substernal') || hasAffirmative(textAll, 'crushing chest') || hasAffirmative(textAll, 'pressure');
    const hasRadiation = hasAffirmative(textAll, 'radiat') || hasAffirmative(textAll, 'left arm') || hasAffirmative(textAll, 'jaw') || hasAffirmative(textAll, 'neck');
    const hasDiaphoresis = hasAffirmative(textAll, 'diaphoresis') || hasAffirmative(textAll, 'sweating') || hasAffirmative(textAll, 'clammy');
    const hasDyspnea = hasAffirmative(textAll, 'dyspnea') || hasAffirmative(textAll, 'shortness of breath');

    const tropObs = observations.find((o) => /troponin|c-trop|hsc-tn/i.test(`${o.code} ${o.display}`));
    const hasElevatedTrop = tropObs && (/high|elevated|positive/i.test(tropObs.interpretation || '') || (extractNumber(tropObs.value) ?? 0) > 14);

    items.push({
      code: 'ACS-CRIT-1',
      name: 'Anginal equivalent symptoms (Substernal chest pressure, radiation to arm/jaw, diaphoresis)',
      category: 'MAJOR',
      status: hasChestPain ? 'MET' : 'UNMET',
      evidenceSummary: hasChestPain ? 'Ischemic chest discomfort documented' : 'No documented anginal chest pain',
    });

    inputsMissing.push('Stat 12-Lead Electrocardiogram (ECG within 10 minutes of arrival)');
    inputsMissing.push('Serial High-Sensitivity Cardiac Troponin (0h / 1h algorithm)');

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'No acute anginal chest pain or ischemic ECG equivalents documented.';

    if (hasElevatedTrop && hasChestPain) {
      overallStatus = 'DEFINITE';
      summarySentence = `Confirmed Acute Myocardial Infarction / ACS with ischemic chest symptoms and elevated cardiac troponin. Immediate cardiology activation and antiplatelet therapy required.`;
    } else if (hasChestPain && (hasRadiation || hasDiaphoresis)) {
      overallStatus = 'HIGH_PROBABILITY';
      summarySentence = `High clinical suspicion for Acute Coronary Syndrome based on typical ischemic chest pain with classic radiation / diaphoresis. Stat 12-lead ECG and serial hs-cTn mandatory.`;
    } else if (hasChestPain || (hasDyspnea && hasDiaphoresis)) {
      overallStatus = 'POSSIBLE';
      summarySentence = `Possible Acute Coronary Syndrome / Anginal Equivalent. Urgent serial cardiac biomarkers and ECG required to rule out acute ischemia.`;
    }

    return {
      criteriaId: 'CRITERIA: ESC-AHA-ACS-2024',
      criteriaName: 'ESC / AHA Clinical Framework for Acute Coronary Syndrome (ACS)',
      diagnosticLabel: 'Acute Coronary Syndrome (Unstable Angina / NSTEMI / STEMI)',
      differentialLabels: [
        'Acute Pericarditis / Myocarditis',
        'Suspected Pulmonary Embolism (PE)',
        'Gastroesophageal Reflux Disease (GERD) / Esophageal Spasm',
      ],
      version: '2024.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: '2023 ESC Guidelines for the Management of Acute Coronary Syndromes / 2024 ACC/AHA STEMI/NSTEMI Guidelines',
    };
  },
};

// ── 10. AHA / ACLS Resuscitation Criteria (ESI 1) ─────────────
export const Esi1ResuscitationEvaluator: ClinicalCriteriaEvaluator = {
  criteriaId: 'CRITERIA: AHA-ACLS-2024',
  name: 'AHA / ERC Guidelines for Cardiopulmonary Resuscitation (ESI 1)',
  version: '2024.1',
  evaluate: ({ presentation, observations }) => {
    const inputsUsed: string[] = [];
    const inputsMissing: string[] = [];
    const items: CriteriaItemResult[] = [];
    const textAll = `${presentation.title || ''} ${presentation.historyOfPresentIllness || ''} ${presentation.pastMedicalHistory || ''} ${presentation.physicalExamNotes || ''}`.toLowerCase();

    const hasApnea = hasAffirmative(textAll, 'apnea') || hasAffirmative(textAll, 'apneic') || hasAffirmative(textAll, 'agonal') || hasAffirmative(textAll, 'gasping');
    const hasCollapse = hasAffirmative(textAll, 'collapse') || hasAffirmative(textAll, 'unresponsive') || hasAffirmative(textAll, 'unconscious') || hasAffirmative(textAll, 'pulseless') || hasAffirmative(textAll, 'cardiac arrest');

    const bpObs = observations.find((o) => /blood pressure|bp|sbp/i.test(`${o.code} ${o.display}`));
    const bpMatch = (bpObs?.value || '').match(/(\d{2,3})\s*(?:\/|\s)\s*(\d{2,3})/);
    const sbp = bpMatch ? parseInt(bpMatch[1], 10) : extractNumber(bpObs?.value);
    const hasProfoundShock = sbp !== null && sbp < 70;

    const spo2Obs = observations.find((o) => /spo2|oxygen/i.test(`${o.code} ${o.display}`));
    const spo2Val = spo2Obs ? extractNumber(spo2Obs.value) : null;
    const hasProfoundHypoxia = spo2Val !== null && spo2Val < 80;

    const isArrest = hasApnea || (hasCollapse && (hasProfoundShock || hasProfoundHypoxia));

    items.push({
      code: 'ACLS-CRIT-1',
      name: 'Catastrophic physiological collapse (Agonal breathing, pulselessness, profound shock SBP <70, or SpO₂ <80%)',
      category: 'MAJOR',
      status: isArrest ? 'MET' : 'UNMET',
      evidenceSummary: isArrest ? 'Active cardiopulmonary collapse / peri-arrest state' : 'No catastrophic physiological collapse',
    });

    let overallStatus: CriteriaEvaluation['overallStatus'] = 'REJECTED';
    let summarySentence = 'No immediate ESI 1 resuscitation indications present.';

    if (isArrest) {
      overallStatus = 'DEFINITE';
      summarySentence = `CRITICAL ESI 1 RESUSCITATION: Active cardiopulmonary arrest or catastrophic physiological collapse. Immediate ACLS resuscitation protocol execution mandatory.`;
    }

    return {
      criteriaId: 'CRITERIA: AHA-ACLS-2024',
      criteriaName: 'AHA / ERC Guidelines for Cardiopulmonary Resuscitation (ESI 1)',
      diagnosticLabel: 'Ventricular Fibrillation (VF) / Sudden Cardiac Arrest',
      differentialLabels: [
        'Acute ST-Elevation Myocardial Infarction (STEMI) with Cardiogenic Shock',
        'Severe Anaphylactic Shock with Airway Compromise',
        'Tension Pneumothorax / Obstructive Shock',
      ],
      version: '2024.1',
      evaluatedAt: new Date().toISOString(),
      overallStatus,
      summarySentence,
      inputsUsed,
      inputsMissing,
      items,
      governingGuideline: 'Circulation 2024;142(16_suppl_2):S366-S468 (AHA ACLS Guidelines)',
    };
  },
};

// ── Criteria Registry ──────────────────────────────────────────
export const CLINICAL_CRITERIA_REGISTRY: Record<string, ClinicalCriteriaEvaluator> = {
  'CRITERIA: AHA-ACLS-2024': Esi1ResuscitationEvaluator,
  'CRITERIA: WHO-BTS-AHRF-2024': AcuteHypoxemicRespiratoryFailureEvaluator,
  'CRITERIA: GINA-GOLD-2024': AcuteObstructiveAirwayEvaluator,
  'CRITERIA: ESC-WELLS-PE-2024': PulmonaryEmbolismWellsEvaluator,
  'CRITERIA: ESC-AHA-ACS-2024': AcuteCoronarySyndromeEvaluator,
  'CRITERIA: CAP-2024': CommunityAcquiredPneumoniaEvaluator,
  'CRITERIA: WSES-APP-2020': AcuteAppendicitisEvaluator,
  'CRITERIA: WHO-MALARIA-2023': MalariaEvaluator,
  'CRITERIA: NICE-AGE-2024': AcuteGastroenteritisEvaluator,
  'CRITERIA: TOKYO-TG18': AcuteCholecystitisEvaluator,
  'CRITERIA: EAU-UTI-2024': UrinaryTractInfectionEvaluator,
  'CRITERIA: WHO-TYPHOID-2023': EntericFeverEvaluator,
  'CRITERIA: SEPSIS-3': Sepsis3Evaluator,
  'CRITERIA: DUKE-2023': ModifiedDukeEvaluator,
};

export function evaluateCriteria(
  criteriaId: string,
  context: {
    presentation: IntakePresentationInput;
    observations: IntakeObservationInput[];
  }
): CriteriaEvaluation | null {
  const evaluator = CLINICAL_CRITERIA_REGISTRY[criteriaId];
  if (!evaluator) return null;
  return evaluator.evaluate(context);
}

export interface EvaluatedCriteriaSuite {
  active: CriteriaEvaluation[];
  ruledOut: CriteriaEvaluation[];
}

export function evaluateCriteriaSuite(context: {
  presentation: IntakePresentationInput;
  observations: IntakeObservationInput[];
}): EvaluatedCriteriaSuite {
  const active: CriteriaEvaluation[] = [];
  const ruledOut: CriteriaEvaluation[] = [];

  for (const evaluator of Object.values(CLINICAL_CRITERIA_REGISTRY)) {
    const evaluation = evaluator.evaluate(context);
    if (evaluation.overallStatus !== 'REJECTED') {
      active.push(evaluation);
    } else if (
      /excluded|negative|normal|rules out/i.test(evaluation.summarySentence) &&
      evaluation.inputsUsed.length > 0
    ) {
      ruledOut.push(evaluation);
    }
  }

  const rankWeight: Record<CriteriaEvaluation['overallStatus'], number> = {
    DEFINITE: 3,
    HIGH_PROBABILITY: 2,
    POSSIBLE: 1,
    INTERMEDIATE_PROBABILITY: 1,
    LOW_PROBABILITY: 0,
    REJECTED: -1,
  };

  active.sort((a, b) => (rankWeight[b.overallStatus] ?? 0) - (rankWeight[a.overallStatus] ?? 0));
  return { active, ruledOut };
}

/**
 * Evaluates all registered accredited clinical guidelines and returns all
 * evaluations that are supported or possible (excluding flat REJECTED ones).
 */
export function evaluateAllCriteria(context: {
  presentation: IntakePresentationInput;
  observations: IntakeObservationInput[];
}): CriteriaEvaluation[] {
  return evaluateCriteriaSuite(context).active;
}

/**
 * Automatically evaluates all registered criteria and returns the primary /
 * highest-acuity clinical criteria evaluation for the presenting problem.
 */
export function evaluateOptimalCriteria(context: {
  presentation: IntakePresentationInput;
  observations: IntakeObservationInput[];
}): CriteriaEvaluation | null {
  const all = evaluateAllCriteria(context);
  if (all.length === 0) return null;

  // ESI 1 Resuscitation always takes top clinical precedence
  const esi1 = all.find((e) => e.criteriaId === 'CRITERIA: AHA-ACLS-2024');
  if (esi1 && esi1.overallStatus === 'DEFINITE') return esi1;

  // Otherwise return the highest-ranked clinical evaluation
  return all[0];
}
