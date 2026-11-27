// ============================================================
// src/lib/knowledge/clinical-disease-kb.ts
// Clinical Disease Knowledge Base
//
// Every disease entry is pure DATA — no disease logic lives
// in the reasoning engine code. The scoring engine is generic
// and applies the same algorithm to every entry.
//
// Schema per entry:
//  id:                   unique identifier
//  label:                display name (shown to clinician)
//  icd11Code:            WHO ICD-11 code (optional)
//  specialty:            clinical domain(s)
//  requiredFeatureSets:  Array of feature arrays. The disease is
//                        eligible only if at least ONE set is
//                        fully satisfied (OR between sets,
//                        AND within each set). Feature names
//                        match ExtractedFeatures keys.
//  supportingFeatures:   Each feature adds weight to the score.
//  contradictingFeatures: Hard contradictions can exclude the entry
//                        or heavily penalise it.
//  hardExclusions:       If ANY of these is true, the entry is
//                        completely excluded from candidates.
//  baseScore:            Minimum score before feature matching.
//  minScoreToAppear:     Threshold below which the entry is
//                        filtered from the differential.
//  status:               'Supported' | 'Uncertain' — the confidence
//                        level if the entry passes threshold.
//  missingInformation:   Standard workup gaps to surface.
//  rationaleTemplate:    Plain-text rationale (displayed to clinician).
// ============================================================

import { ExtractedFeatures } from '../intelligence/feature-extractor';

export interface DiseaseFeatureWeight {
  feature: keyof ExtractedFeatures;
  weight: number;
}

export interface DiseaseKbEntry {
  id: string;
  label: string;
  icd11Code?: string;
  specialty: string[];
  // Eligibility gate: at least ONE set fully present (OR of ANDs)
  requiredFeatureSets: Array<Array<keyof ExtractedFeatures>>;
  // Scoring: each present feature adds weight
  supportingFeatures: DiseaseFeatureWeight[];
  // Contradictions: each present feature subtracts weight (may go negative)
  contradictingFeatures: DiseaseFeatureWeight[];
  // Hard exclusion: if ANY of these is true, entry is completely dropped
  hardExclusions: Array<keyof ExtractedFeatures>;
  baseScore: number;
  minScoreToAppear: number;
  defaultStatus: 'Supported' | 'Uncertain';
  // If these features are present, upgrade status to Supported regardless
  upgradeToSupportedIf?: Array<Array<keyof ExtractedFeatures>>;
  missingInformation: string[];
  rationaleTemplate: string;
}

export const CLINICAL_DISEASE_KB: DiseaseKbEntry[] = [

  // ═══════════════════════════════════════════════════════
  // CARDIOLOGY
  // ═══════════════════════════════════════════════════════

  {
    id: 'acs-nstemi',
    label: 'Acute Coronary Syndrome / NSTEMI',
    icd11Code: 'BA80',
    specialty: ['Cardiology', 'Emergency'],
    requiredFeatureSets: [
      ['chestPainSubsternal'],
      ['elevatedTroponin'],
    ],
    supportingFeatures: [
      { feature: 'chestPainSubsternal', weight: 8 },
      { feature: 'elevatedTroponin', weight: 14 },
      { feature: 'tachycardia', weight: 2 },
      { feature: 'diaphoresis', weight: 3 },
      { feature: 'nausea', weight: 2 },
      { feature: 'hypotension', weight: 3 },
      { feature: 'dyspnea', weight: 2 },
    ],
    contradictingFeatures: [
      { feature: 'chestPainTearing', weight: -6 },   // dissection more likely
      { feature: 'chestPainPleuritic', weight: -4 }, // PE/pleurisy more likely
      { feature: 'murphySign', weight: -4 },
      { feature: 'rlqPain', weight: -5 },
      { feature: 'tropicalTravel', weight: -2 },
    ],
    hardExclusions: [],
    baseScore: 2,
    minScoreToAppear: 8,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [['elevatedTroponin', 'chestPainSubsternal']],
    missingInformation: [
      'Serial high-sensitivity troponin at 0h, 3h, and 6h',
      '12-lead ECG with repeat at 20–30 minutes',
      'Echocardiography for regional wall motion abnormalities',
    ],
    rationaleTemplate:
      'Substernal chest pain with pressure/radiation quality. Elevated cardiac biomarkers (troponin) and/or ischaemic ECG changes indicate acute myocardial injury. Serial troponin and urgent cardiology review indicated.',
  },

  {
    id: 'stemi-cardiogenic-shock',
    label: 'Acute ST-Elevation MI (STEMI) with Cardiogenic Shock',
    icd11Code: 'BA41',
    specialty: ['Cardiology', 'Critical Care'],
    requiredFeatureSets: [
      ['cardiacArrest', 'chestPain'],
      ['cardiacArrest', 'elevatedTroponin'],
    ],
    supportingFeatures: [
      { feature: 'cardiacArrest', weight: 20 },
      { feature: 'elevatedTroponin', weight: 12 },
      { feature: 'profoundHypotension', weight: 10 },
    ],
    contradictingFeatures: [],
    hardExclusions: [],
    baseScore: 10,
    minScoreToAppear: 20,
    defaultStatus: 'Supported',
    missingInformation: [
      'Emergency 12-lead ECG for STEMI pattern post-ROSC',
      'Cardiac Catheterization Lab activation for primary PCI',
    ],
    rationaleTemplate:
      'Acute coronary occlusion causing malignant arrhythmia and cardiogenic shock. Emergent reperfusion indicated.',
  },

  {
    id: 'adhf',
    label: 'Acute Decompensated Heart Failure (ADHF)',
    icd11Code: 'BD10',
    specialty: ['Cardiology', 'General Medicine'],
    requiredFeatureSets: [
      ['dyspnea', 'oedema'],
      ['dyspnea', 'elevatedBnp'],
      ['dyspnea', 'crackles', 'jvd'],
    ],
    supportingFeatures: [
      { feature: 'dyspnea', weight: 6 },
      { feature: 'oedema', weight: 6 },
      { feature: 'elevatedBnp', weight: 10 },
      { feature: 'crackles', weight: 4 },
      { feature: 'jvd', weight: 4 },
      { feature: 'tachycardia', weight: 2 },
      { feature: 'hypoxemia', weight: 3 },
    ],
    contradictingFeatures: [
      { feature: 'murphySign', weight: -5 },
      { feature: 'rlqPain', weight: -5 },
      { feature: 'tropicalTravel', weight: -3 },
    ],
    hardExclusions: [],
    baseScore: 2,
    minScoreToAppear: 10,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['elevatedBnp', 'oedema', 'dyspnea'],
      ['crackles', 'jvd', 'dyspnea', 'oedema'],
    ],
    missingInformation: [
      'Serum BNP / NT-proBNP and chest radiograph (pulmonary oedema pattern)',
      'Transthoracic echocardiography (systolic vs diastolic failure, EF)',
      'Serial fluid balance and daily weights',
    ],
    rationaleTemplate:
      'Dyspnoea with bilateral oedema, raised JVP, and crackles consistent with acute pulmonary oedema from decompensated cardiac failure. Elevated BNP supports cardiac aetiology.',
  },

  {
    id: 'aortic-dissection',
    label: 'Acute Aortic Dissection',
    icd11Code: 'BA90',
    specialty: ['Cardiology', 'Vascular Surgery', 'Emergency'],
    requiredFeatureSets: [
      ['chestPainTearing'],
      ['bpArmDifferential'],
      ['chestPainTearing', 'hypertension'] as any,
    ],
    supportingFeatures: [
      { feature: 'chestPainTearing', weight: 14 },
      { feature: 'bpArmDifferential', weight: 12 },
      { feature: 'hypotension', weight: 4 },
      { feature: 'dyspnea', weight: 2 },
      { feature: 'tachycardia', weight: 2 },
    ],
    contradictingFeatures: [
      { feature: 'elevatedTroponin', weight: -3 },   // troponin alone favours ACS
      { feature: 'chestPainPleuritic', weight: -4 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 10,
    defaultStatus: 'Supported',
    missingInformation: [
      'Emergent CT Angiography (CTA) of Chest, Abdomen, and Pelvis',
      'Bilateral brachial blood pressure and peripheral pulse examination',
      'Stat 12-lead ECG, type & crossmatch, urgent vascular surgery consultation',
    ],
    rationaleTemplate:
      'Sudden-onset tearing / ripping chest or interscapular pain with inter-arm blood pressure differential is the hallmark presentation of acute aortic dissection. Emergent CTA is mandatory.',
  },

  {
    id: 'infective-endocarditis',
    label: 'Definite Infective Endocarditis (Modified Duke Criteria)',
    icd11Code: 'BA80.1',
    specialty: ['Cardiology', 'Infectious Disease'],
    requiredFeatureSets: [
      ['typicalIeOrganism', 'newMurmur'],
      ['vegetation', 'fever'],
      ['janewaySplinter', 'positiveBloodCulture'],
      ['typicalIeOrganism', 'fever', 'ivDrugUse'],
    ],
    supportingFeatures: [
      { feature: 'typicalIeOrganism', weight: 12 },
      { feature: 'vegetation', weight: 12 },
      { feature: 'positiveBloodCulture', weight: 10 },
      { feature: 'newMurmur', weight: 7 },
      { feature: 'janewaySplinter', weight: 6 },
      { feature: 'fever', weight: 4 },
      { feature: 'ivDrugUse', weight: 4 },
    ],
    contradictingFeatures: [],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 14,
    defaultStatus: 'Supported',
    missingInformation: [
      'Three sets of blood cultures from separate sites before antibiotics',
      'Transthoracic echocardiography (TTE) → transoesophageal (TOE) if TTE non-diagnostic',
      'Modified Duke Criteria formal documentation',
    ],
    rationaleTemplate:
      'Modified Duke Criteria met: typical IE organism in blood cultures and/or echocardiographic vegetation, with supporting findings (new murmur, Janeway/Osler/Roth lesions).',
  },

  // ═══════════════════════════════════════════════════════
  // PULMONOLOGY
  // ═══════════════════════════════════════════════════════

  {
    id: 'cap',
    label: 'Community-Acquired Pneumonia (CAP)',
    icd11Code: 'CA40',
    specialty: ['Pulmonology', 'General Medicine', 'Emergency'],
    requiredFeatureSets: [
      ['consolidation'],
      ['productiveCough', 'crackles', 'fever'],
      ['productiveCough', 'crackles', 'leukocytosis'],
    ],
    supportingFeatures: [
      { feature: 'consolidation', weight: 10 },
      { feature: 'crackles', weight: 5 },
      { feature: 'productiveCough', weight: 5 },
      { feature: 'fever', weight: 3 },
      { feature: 'leukocytosis', weight: 4 },
      { feature: 'hypoxemia', weight: 3 },
      { feature: 'tachypnea', weight: 2 },
      { feature: 'tachycardia', weight: 1 },
    ],
    contradictingFeatures: [
      { feature: 'thunderclapHeadache', weight: -6 },
      { feature: 'chestPainTearing', weight: -5 },
      { feature: 'murphySign', weight: -4 },
      { feature: 'rlqPain', weight: -4 },
      { feature: 'seizure', weight: -4 },
    ],
    hardExclusions: [],
    baseScore: 2,
    minScoreToAppear: 10,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['consolidation', 'productiveCough', 'fever'],
      ['consolidation', 'crackles', 'leukocytosis'],
    ],
    missingInformation: [
      'Portable or PA chest radiograph (CXR)',
      'Sputum Gram stain, culture & antimicrobial sensitivities',
      'CURB-65 severity score and blood cultures (if severe)',
    ],
    rationaleTemplate:
      'Lower respiratory tract infection with consolidation, purulent sputum, fever, and focal crackles consistent with CAP. IDSA/ATS severity assessment and appropriate antibiotic therapy indicated.',
  },

  {
    id: 'pulmonary-embolism',
    label: 'Pulmonary Embolism (PE)',
    icd11Code: 'BA81',
    specialty: ['Pulmonology', 'Emergency', 'Haematology'],
    requiredFeatureSets: [
      ['dyspnea', 'chestPainPleuritic'],
      ['dyspnea', 'haemoptysis'],
      ['unilateralLegSwelling', 'dyspnea'],
      ['dDimerElevated', 'dyspnea'],
      ['recentLongFlight', 'dyspnea'],
    ],
    supportingFeatures: [
      { feature: 'chestPainPleuritic', weight: 7 },
      { feature: 'dyspnea', weight: 5 },
      { feature: 'haemoptysis', weight: 7 },
      { feature: 'unilateralLegSwelling', weight: 7 },
      { feature: 'calfTenderness', weight: 5 },
      { feature: 'tachycardia', weight: 3 },
      { feature: 'tachypnea', weight: 3 },
      { feature: 'hypoxemia', weight: 4 },
      { feature: 'recentLongFlight', weight: 5 },
      { feature: 'dDimerElevated', weight: 6 },
      { feature: 'dvtHistory', weight: 4 },
      { feature: 'immobilisation', weight: 3 },
      { feature: 'recentSurgery', weight: 3 },
    ],
    contradictingFeatures: [
      { feature: 'productiveCough', weight: -3 },
      { feature: 'consolidation', weight: -4 },
      { feature: 'murphySign', weight: -5 },
      { feature: 'rlqPain', weight: -5 },
    ],
    hardExclusions: [],
    baseScore: 2,
    minScoreToAppear: 10,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['unilateralLegSwelling', 'haemoptysis', 'dyspnea'],
      ['dDimerElevated', 'chestPainPleuritic', 'tachycardia'],
    ],
    missingInformation: [
      'Wells PE Score calculation',
      'Stat CT Pulmonary Angiography (CTPA)',
      'D-Dimer (if low pre-test probability) and ECG',
    ],
    rationaleTemplate:
      'Acute pleuritic chest pain, dyspnoea, and hypoxaemia with risk factors (DVT, prolonged immobilisation) consistent with ESC 2024 Wells/Geneva criteria for PE. Emergent CTPA indicated.',
  },

  {
    id: 'tension-pneumothorax',
    label: 'Pneumothorax (Spontaneous / Tension)',
    icd11Code: 'CB21',
    specialty: ['Pulmonology', 'Emergency', 'Surgery'],
    requiredFeatureSets: [
      ['abscentBreathSounds', 'dyspnea'],
      ['trachealDeviation', 'dyspnea'],
      ['abscentBreathSounds', 'chestPain'],
    ],
    supportingFeatures: [
      { feature: 'abscentBreathSounds', weight: 12 },
      { feature: 'trachealDeviation', weight: 10 },
      { feature: 'dyspnea', weight: 5 },
      { feature: 'chestPain', weight: 4 },
      { feature: 'hypoxemia', weight: 4 },
      { feature: 'tachycardia', weight: 3 },
      { feature: 'jvd', weight: 4 },
      { feature: 'hypotension', weight: 3 },
    ],
    contradictingFeatures: [
      { feature: 'productiveCough', weight: -4 },
      { feature: 'murphySign', weight: -5 },
      { feature: 'rlqPain', weight: -5 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 12,
    defaultStatus: 'Supported',
    missingInformation: [
      'Portable erect CXR (absence of lung markings, mediastinal shift)',
      'Needle decompression if tension pneumothorax suspected clinically',
      'Tube thoracostomy / intercostal drain for confirmed pneumothorax',
    ],
    rationaleTemplate:
      'Absent ipsilateral breath sounds, respiratory distress, and tracheal deviation indicate pneumothorax — tension physiology until proven otherwise. Emergent decompression if haemodynamically compromised.',
  },

  {
    id: 'asthma-exacerbation',
    label: 'Acute Asthma Exacerbation / Bronchospasm',
    icd11Code: 'CA23',
    specialty: ['Pulmonology', 'Emergency'],
    requiredFeatureSets: [
      ['wheeze', 'dyspnea'],
    ],
    supportingFeatures: [
      { feature: 'wheeze', weight: 10 },
      { feature: 'dyspnea', weight: 6 },
      { feature: 'tachypnea', weight: 3 },
      { feature: 'hypoxemia', weight: 4 },
      { feature: 'tachycardia', weight: 2 },
      { feature: 'cough', weight: 2 },
    ],
    contradictingFeatures: [
      { feature: 'productiveCough', weight: -3 },
      { feature: 'fever', weight: -2 },
      { feature: 'rlqPain', weight: -5 },
    ],
    hardExclusions: [],
    baseScore: 3,
    minScoreToAppear: 10,
    defaultStatus: 'Supported',
    missingInformation: [
      'Peak Expiratory Flow Rate (PEFR) and % predicted',
      'Pulse oximetry and arterial blood gas if severe (SpO2 < 92%)',
      'Short-acting bronchodilator response assessment',
    ],
    rationaleTemplate:
      'Acute bronchospasm with wheeze, dyspnoea, and prolonged expiratory phase consistent with acute asthma or COPD exacerbation.',
  },

  // ═══════════════════════════════════════════════════════
  // GASTROENTEROLOGY / SURGERY
  // ═══════════════════════════════════════════════════════

  {
    id: 'acute-appendicitis',
    label: 'Acute Appendicitis',
    icd11Code: 'DC80',
    specialty: ['General Surgery', 'Emergency'],
    requiredFeatureSets: [
      ['rlqPain', 'mcburneyTenderness'],
      ['rlqPain', 'fever', 'leukocytosis'],
      ['rlqPain', 'nausea', 'guarding'],
    ],
    supportingFeatures: [
      { feature: 'rlqPain', weight: 10 },
      { feature: 'mcburneyTenderness', weight: 10 },
      { feature: 'guarding', weight: 6 },
      { feature: 'rebound', weight: 6 },
      { feature: 'fever', weight: 4 },
      { feature: 'leukocytosis', weight: 5 },
      { feature: 'nausea', weight: 2 },
      { feature: 'vomiting', weight: 2 },
    ],
    contradictingFeatures: [
      { feature: 'murphySign', weight: -4 },
      { feature: 'ruqPain', weight: -4 },
      { feature: 'thunderclapHeadache', weight: -6 },
      { feature: 'chestPainSubsternal', weight: -6 },
    ],
    hardExclusions: [],
    baseScore: 3,
    minScoreToAppear: 12,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['rlqPain', 'mcburneyTenderness', 'guarding', 'fever'],
      ['rlqPain', 'mcburneyTenderness', 'leukocytosis'],
    ],
    missingInformation: [
      'Urgent surgical consultation for appendectomy evaluation (NPO / IV fluids)',
      'Abdominal ultrasound (appendix diameter > 6 mm non-compressible)',
      'CT Abdomen/Pelvis with IV contrast if ultrasound non-diagnostic',
      'Full blood count, CRP, and urinalysis to exclude renal colic',
    ],
    rationaleTemplate:
      'RLQ pain migrating from periumbilical with McBurney/Rovsing tenderness, fever, and leukocytosis consistent with WSES Jerusalem 2020 criteria for acute appendicitis.',
  },

  {
    id: 'mesenteric-adenitis',
    label: 'Mesenteric Adenitis / Meckel Diverticulum',
    icd11Code: '1B12',
    specialty: ['General Surgery', 'Pediatrics', 'Gastroenterology'],
    requiredFeatureSets: [
      ['rlqPain', 'fever'],
      ['rlqPain', 'leukocytosis'],
    ],
    supportingFeatures: [
      { feature: 'rlqPain', weight: 7 },
      { feature: 'fever', weight: 4 },
      { feature: 'leukocytosis', weight: 3 },
      { feature: 'nausea', weight: 2 },
    ],
    contradictingFeatures: [
      { feature: 'guarding', weight: -2 },
      { feature: 'rebound', weight: -2 },
      { feature: 'murphySign', weight: -5 },
    ],
    hardExclusions: [],
    baseScore: 2,
    minScoreToAppear: 8,
    defaultStatus: 'Uncertain',
    missingInformation: [
      'Abdominal ultrasound to evaluate mesenteric lymphadenopathy vs non-compressible appendix',
      'Serial abdominal examination if appendicitis is not yet excluded',
    ],
    rationaleTemplate:
      'RLQ abdominal pain with fever or leukocytosis can mimic acute appendicitis; mesenteric adenitis or Meckel diverticulum remains a key differential until imaging excludes appendiceal inflammation.',
  },

  {
    id: 'acute-cholecystitis',
    label: 'Acute Cholecystitis',
    icd11Code: 'DC22',
    specialty: ['General Surgery', 'Gastroenterology'],
    requiredFeatureSets: [
      ['murphySign'],
      ['ruqPain', 'fever'],
      ['ruqPain', 'nausea', 'jaundice'],
    ],
    supportingFeatures: [
      { feature: 'murphySign', weight: 12 },
      { feature: 'ruqPain', weight: 8 },
      { feature: 'fever', weight: 4 },
      { feature: 'nausea', weight: 2 },
      { feature: 'vomiting', weight: 2 },
      { feature: 'leukocytosis', weight: 4 },
      { feature: 'jaundice', weight: 3 },
    ],
    contradictingFeatures: [
      { feature: 'rlqPain', weight: -5 },
      { feature: 'mcburneyTenderness', weight: -5 },
      { feature: 'thunderclapHeadache', weight: -7 },
      { feature: 'chestPainSubsternal', weight: -7 },
    ],
    hardExclusions: [],
    baseScore: 3,
    minScoreToAppear: 10,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['murphySign', 'fever', 'leukocytosis'],
      ['murphySign', 'ruqPain', 'jaundice'],
    ],
    missingInformation: [
      'RUQ abdominal ultrasound (gallbladder wall > 4 mm, pericholecystic fluid, positive sonographic Murphy)',
      'Liver function panel: bilirubin, ALP, GGT, AST, ALT',
      'Surgical review for laparoscopic cholecystectomy planning',
    ],
    rationaleTemplate:
      'RUQ pain with positive Murphy sign, fever, and nausea consistent with Tokyo Guidelines TG18 criteria for acute cholecystitis. Urgent biliary ultrasound required.',
  },

  {
    id: 'acute-pancreatitis',
    label: 'Acute Pancreatitis',
    icd11Code: 'DC31',
    specialty: ['Gastroenterology', 'General Surgery'],
    requiredFeatureSets: [
      ['elevatedLipase'],
      ['epigastricPain', 'vomiting', 'alcoholUse'],
    ],
    supportingFeatures: [
      { feature: 'elevatedLipase', weight: 14 },
      { feature: 'epigastricPain', weight: 7 },
      { feature: 'vomiting', weight: 3 },
      { feature: 'tachycardia', weight: 2 },
      { feature: 'fever', weight: 2 },
      { feature: 'alcoholUse', weight: 3 },
    ],
    contradictingFeatures: [
      { feature: 'rlqPain', weight: -5 },
      { feature: 'murphySign', weight: -3 },
    ],
    hardExclusions: [],
    baseScore: 3,
    minScoreToAppear: 10,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [['elevatedLipase', 'epigastricPain']],
    missingInformation: [
      'Serum lipase > 3× ULN confirmation',
      'Abdominal ultrasound for gallstone pancreatitis',
      'CT Abdomen (Balthazar scoring) if severe or no improvement at 48h',
    ],
    rationaleTemplate:
      'Acute epigastric pain radiating to the back with markedly elevated serum lipase meets Atlanta 2012 classification criteria for acute pancreatitis.',
  },

  {
    id: 'mesenteric-ischemia',
    label: 'Acute Mesenteric Ischemia',
    icd11Code: 'DB97',
    specialty: ['Vascular Surgery', 'Gastroenterology', 'Emergency'],
    requiredFeatureSets: [
      ['painOutOfProportion', 'elevatedLactate'],
      ['abdominalPain', 'elevatedLactate', 'tachycardia'],
      ['painOutOfProportion', 'abdominalPain'],
    ],
    supportingFeatures: [
      { feature: 'painOutOfProportion', weight: 14 },
      { feature: 'elevatedLactate', weight: 10 },
      { feature: 'abdominalPain', weight: 5 },
      { feature: 'tachycardia', weight: 3 },
      { feature: 'nausea', weight: 2 },
      { feature: 'vomiting', weight: 2 },
      { feature: 'rectalBleeding', weight: 3 },
    ],
    contradictingFeatures: [
      { feature: 'rlqPain', weight: -3 },
      { feature: 'murphySign', weight: -4 },
      { feature: 'thunderclapHeadache', weight: -7 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 12,
    defaultStatus: 'Supported',
    missingInformation: [
      'Emergent biphasic CT Angiography (CTA) Abdomen/Pelvis (mesenteric vessels)',
      'Serial arterial blood gas (ABG) and serum lactate',
      'Urgent vascular / general surgery consultation',
    ],
    rationaleTemplate:
      'Severe abdominal pain disproportionate to examination findings with elevated lactate and vascular risk strongly suggests acute mesenteric ischemia — a surgical emergency.',
  },

  {
    id: 'upper-gi-bleed',
    label: 'Acute Upper Gastrointestinal Hemorrhage',
    icd11Code: 'DD50',
    specialty: ['Gastroenterology', 'Emergency'],
    requiredFeatureSets: [
      ['haematemesis'],
      ['melena'],
      ['anaemia', 'haematemesis'],
    ],
    supportingFeatures: [
      { feature: 'haematemesis', weight: 14 },
      { feature: 'melena', weight: 12 },
      { feature: 'anaemia', weight: 5 },
      { feature: 'hypotension', weight: 5 },
      { feature: 'tachycardia', weight: 3 },
      { feature: 'alteredConsciousness', weight: 2 },
    ],
    contradictingFeatures: [],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 12,
    defaultStatus: 'Supported',
    missingInformation: [
      'Type & crossmatch for packed red blood cells (PRBCs)',
      'Full blood count, coagulation screen, urea/creatinine ratio',
      'Urgent upper endoscopy (EGD) and Glasgow-Blatchford risk score',
    ],
    rationaleTemplate:
      'Overt upper GI haemorrhage (haematemesis / melaena) with potential haemodynamic instability. Urgent endoscopy and resuscitation indicated.',
  },

  // ═══════════════════════════════════════════════════════
  // NEUROLOGY
  // ═══════════════════════════════════════════════════════

  {
    id: 'ischemic-stroke',
    label: 'Acute Ischemic Stroke / CVA',
    icd11Code: '8B20',
    specialty: ['Neurology', 'Emergency'],
    requiredFeatureSets: [
      ['hemiparesis'],
      ['facialDroop', 'dysarthria'],
      ['aphasia', 'hemiparesis'],
    ],
    supportingFeatures: [
      { feature: 'hemiparesis', weight: 12 },
      { feature: 'facialDroop', weight: 10 },
      { feature: 'dysarthria', weight: 8 },
      { feature: 'aphasia', weight: 10 },
      { feature: 'alteredConsciousness', weight: 3 },
      { feature: 'tachycardia', weight: 1 },
    ],
    contradictingFeatures: [
      { feature: 'thunderclapHeadache', weight: -4 },  // SAH first
      { feature: 'fever', weight: -2 },
      { feature: 'murphySign', weight: -6 },
      { feature: 'rlqPain', weight: -6 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 12,
    defaultStatus: 'Supported',
    missingInformation: [
      'Stat non-contrast head CT (< 25 min door-to-imaging) to exclude ICH',
      'CTA Head and Neck for large vessel occlusion (LVO)',
      'NIH Stroke Scale (NIHSS) and time-last-known-well calculation',
    ],
    rationaleTemplate:
      'Sudden focal neurological deficit (hemiparesis, facial droop, aphasia/dysarthria) is a Code Stroke until proven otherwise. Emergent CT brain and thrombolysis/thrombectomy evaluation required.',
  },

  {
    id: 'subarachnoid-haemorrhage',
    label: 'Subarachnoid Haemorrhage (SAH)',
    icd11Code: '8B00',
    specialty: ['Neurology', 'Neurosurgery', 'Emergency'],
    requiredFeatureSets: [
      ['thunderclapHeadache'],
      ['thunderclapHeadache', 'nuchalRigidity'],
      ['thunderclapHeadache', 'photophobia'],
    ],
    supportingFeatures: [
      { feature: 'thunderclapHeadache', weight: 18 },
      { feature: 'nuchalRigidity', weight: 7 },
      { feature: 'photophobia', weight: 6 },
      { feature: 'vomiting', weight: 4 },
      { feature: 'alteredConsciousness', weight: 5 },
    ],
    contradictingFeatures: [
      { feature: 'fever', weight: -3 },
      { feature: 'rlqPain', weight: -7 },
      { feature: 'murphySign', weight: -7 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 14,
    defaultStatus: 'Supported',
    missingInformation: [
      'Stat non-contrast Head CT (< 6 hours from onset)',
      'CT Angiography of Circle of Willis',
      'Lumbar puncture for xanthochromia if CT negative and clinical suspicion persists',
    ],
    rationaleTemplate:
      'Instantaneous maximum-intensity ("thunderclap") headache mandates emergent exclusion of aneurysmal SAH. 1 in 10 thunderclap headaches represent SAH.',
  },

  {
    id: 'bacterial-meningitis',
    label: 'Acute Bacterial Meningitis',
    icd11Code: '1C82',
    specialty: ['Neurology', 'Infectious Disease', 'Emergency'],
    requiredFeatureSets: [
      ['nuchalRigidity', 'fever', 'headache'],
      ['kernigBrudzinski', 'fever'],
      ['petechiae', 'fever', 'alteredConsciousness'],
    ],
    supportingFeatures: [
      { feature: 'nuchalRigidity', weight: 10 },
      { feature: 'fever', weight: 7 },
      { feature: 'headache', weight: 5 },
      { feature: 'photophobia', weight: 5 },
      { feature: 'petechiae', weight: 8 },
      { feature: 'alteredConsciousness', weight: 5 },
      { feature: 'kernigBrudzinski', weight: 7 },
      { feature: 'vomiting', weight: 2 },
    ],
    contradictingFeatures: [
      { feature: 'murphySign', weight: -6 },
      { feature: 'rlqPain', weight: -6 },
      { feature: 'elevatedTroponin', weight: -4 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 14,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['nuchalRigidity', 'fever', 'petechiae'],
      ['kernigBrudzinski', 'fever', 'alteredConsciousness'],
    ],
    missingInformation: [
      'Blood cultures × 2 before antibiotics; DO NOT delay antibiotics for LP',
      'Non-contrast Head CT before lumbar puncture if focal neurology / papilloedema',
      'CSF analysis: cell count, protein, glucose, Gram stain, culture',
    ],
    rationaleTemplate:
      'Meningeal triad (fever, nuchal rigidity, headache) with altered consciousness and/or petechial rash constitutes meningococcal sepsis until proven otherwise. Empirical antibiotics must not be delayed.',
  },

  {
    id: 'seizure',
    label: 'Acute Seizure / Status Epilepticus',
    icd11Code: '8A60',
    specialty: ['Neurology', 'Emergency'],
    requiredFeatureSets: [
      ['seizure'],
      ['postIctalState'],
    ],
    supportingFeatures: [
      { feature: 'seizure', weight: 16 },
      { feature: 'postIctalState', weight: 10 },
      { feature: 'alteredConsciousness', weight: 4 },
      { feature: 'tachycardia', weight: 2 },
    ],
    contradictingFeatures: [
      { feature: 'murphySign', weight: -6 },
      { feature: 'rlqPain', weight: -6 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 14,
    defaultStatus: 'Supported',
    missingInformation: [
      'Point-of-care capillary glucose and electrolytes (Na+, Ca2+, Mg2+)',
      'Non-contrast Head CT and EEG',
      'Antiepileptic drug levels and urine toxicology screen',
    ],
    rationaleTemplate:
      'Witnessed tonic-clonic seizure with post-ictal confusion and tongue biting. Metabolic, structural, and toxic precipitants must be systematically excluded.',
  },

  // ═══════════════════════════════════════════════════════
  // INFECTIOUS DISEASE & SEPSIS
  // ═══════════════════════════════════════════════════════

  {
    id: 'malaria',
    label: 'Malaria (Plasmodium Infection)',
    icd11Code: '1F40',
    specialty: ['Infectious Disease', 'Tropical Medicine'],
    requiredFeatureSets: [
      ['fever', 'tropicalTravel'],
      ['fever', 'rigors', 'splenomegaly'],
      ['positiveMalariaRdt'],
    ],
    supportingFeatures: [
      { feature: 'fever', weight: 7 },
      { feature: 'rigors', weight: 8 },
      { feature: 'tropicalTravel', weight: 10 },
      { feature: 'splenomegaly', weight: 7 },
      { feature: 'thrombocytopaenia', weight: 6 },
      { feature: 'anaemia', weight: 4 },
      { feature: 'positiveMalariaRdt', weight: 20 },
      { feature: 'alteredConsciousness', weight: 5 }, // cerebral malaria
    ],
    contradictingFeatures: [
      { feature: 'negativeMalariaRdt', weight: -18 },
      { feature: 'productiveCough', weight: -4 },
      { feature: 'murphySign', weight: -5 },
      { feature: 'rlqPain', weight: -5 },
    ],
    hardExclusions: ['negativeMalariaRdt'],
    baseScore: 2,
    minScoreToAppear: 10,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['positiveMalariaRdt'],
      ['fever', 'rigors', 'tropicalTravel', 'splenomegaly'],
    ],
    missingInformation: [
      'Malaria Rapid Diagnostic Test (RDT) and Giemsa thick/thin blood film',
      'Full blood count (thrombocytopenia), LFTs, renal panel',
      'Parasite species identification (P. falciparum vs vivax vs malariae)',
    ],
    rationaleTemplate:
      'Cyclical fever with rigors and sub-Saharan / tropical travel history strongly warrants malaria investigation. WHO 2023 guidelines require RDT and blood film confirmation before treatment.',
  },

  {
    id: 'urosepsis-pyelonephritis',
    label: 'Acute Pyelonephritis / Complicated UTI (Urosepsis)',
    icd11Code: 'GC10',
    specialty: ['Urology', 'Infectious Disease', 'General Medicine'],
    requiredFeatureSets: [
      ['cvaTenderness', 'fever'],
      ['flankPain', 'fever'],
      ['positiveUrinalysis', 'fever', 'tachycardia'],
      ['dysuria', 'flankPain'],
    ],
    supportingFeatures: [
      { feature: 'cvaTenderness', weight: 10 },
      { feature: 'flankPain', weight: 7 },
      { feature: 'fever', weight: 5 },
      { feature: 'positiveUrinalysis', weight: 8 },
      { feature: 'dysuria', weight: 5 },
      { feature: 'urinaryFrequency', weight: 3 },
      { feature: 'nausea', weight: 2 },
      { feature: 'tachycardia', weight: 2 },
      { feature: 'elevatedLactate', weight: 5 }, // septic
    ],
    contradictingFeatures: [
      { feature: 'murphySign', weight: -4 },
      { feature: 'rlqPain', weight: -3 },
      { feature: 'thunderclapHeadache', weight: -7 },
    ],
    hardExclusions: [],
    baseScore: 2,
    minScoreToAppear: 10,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['cvaTenderness', 'fever', 'positiveUrinalysis'],
      ['flankPain', 'fever', 'leukocytosis'],
    ],
    missingInformation: [
      'Clean-catch MSU dipstick and urine microscopy / culture',
      'Blood cultures × 2 if systemically unwell',
      'Renal ultrasound if not improving or abscess suspected',
    ],
    rationaleTemplate:
      'CVA tenderness with systemic fever and pyuria consistent with upper urinary tract infection (pyelonephritis). Systemic inflammatory response warrants sepsis bundle evaluation.',
  },

  {
    id: 'sepsis-septic-shock',
    label: 'Sepsis / Septic Shock (Sepsis-3 Criteria)',
    icd11Code: 'MG40',
    specialty: ['Critical Care', 'Emergency', 'Infectious Disease'],
    requiredFeatureSets: [
      ['fever', 'tachycardia', 'tachypnea'],
      ['elevatedLactate', 'hypotension', 'fever'],
      ['alteredConsciousness', 'fever', 'tachycardia'],
    ],
    supportingFeatures: [
      { feature: 'fever', weight: 5 },
      { feature: 'tachycardia', weight: 5 },
      { feature: 'tachypnea', weight: 5 },
      { feature: 'hypotension', weight: 8 },
      { feature: 'elevatedLactate', weight: 10 },
      { feature: 'alteredConsciousness', weight: 6 },
      { feature: 'leukocytosis', weight: 4 },
    ],
    contradictingFeatures: [
      { feature: 'thunderclapHeadache', weight: -4 },
      { feature: 'elevatedTroponin', weight: -2 },
    ],
    hardExclusions: [],
    baseScore: 2,
    minScoreToAppear: 14,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['elevatedLactate', 'hypotension', 'fever', 'tachycardia'],
      ['alteredConsciousness', 'fever', 'tachycardia', 'tachypnea'],
    ],
    missingInformation: [
      'qSOFA and SOFA score (organ dysfunction assessment)',
      'Blood cultures × 2, full lactate, urine culture, CXR',
      'Hour-1 Sepsis Bundle: 30 mL/kg IV crystalloid, broad-spectrum antibiotics, vasopressors if MAP < 65',
    ],
    rationaleTemplate:
      'Life-threatening organ dysfunction due to dysregulated host response to infection (Sepsis-3). Elevated lactate or hypotension with fever and organ dysfunction indicates septic shock.',
  },

  // ═══════════════════════════════════════════════════════
  // ENDOCRINOLOGY / METABOLIC
  // ═══════════════════════════════════════════════════════

  {
    id: 'dka',
    label: 'Diabetic Ketoacidosis (DKA) / Severe Metabolic Crisis',
    icd11Code: '5A11',
    specialty: ['Endocrinology', 'Emergency'],
    requiredFeatureSets: [
      ['hyperglycaemia', 'ketones'],
      ['kussmaul', 'hyperglycaemia'],
      ['fruitBreath', 'polyuria'],
    ],
    supportingFeatures: [
      { feature: 'hyperglycaemia', weight: 12 },
      { feature: 'ketones', weight: 12 },
      { feature: 'kussmaul', weight: 8 },
      { feature: 'fruitBreath', weight: 6 },
      { feature: 'polyuria', weight: 4 },
      { feature: 'polydipsia', weight: 4 },
      { feature: 'nausea', weight: 2 },
      { feature: 'vomiting', weight: 2 },
      { feature: 'tachycardia', weight: 2 },
    ],
    contradictingFeatures: [
      { feature: 'thunderclapHeadache', weight: -5 },
      { feature: 'rlqPain', weight: -3 },
      { feature: 'murphySign', weight: -5 },
    ],
    hardExclusions: [],
    baseScore: 3,
    minScoreToAppear: 12,
    defaultStatus: 'Supported',
    missingInformation: [
      'Capillary and venous blood glucose, serum ketones, arterial blood gas (pH, HCO3)',
      'Serum electrolytes (Na+, K+), anion gap calculation',
      'Insulin infusion protocol and fluid resuscitation (normal saline)',
    ],
    rationaleTemplate:
      'Hyperglycaemia with ketosis, Kussmaul breathing, and metabolic acidosis meets DKA diagnostic criteria. Aggressive insulin therapy and fluid replacement with electrolyte monitoring is mandatory.',
  },

  // ═══════════════════════════════════════════════════════
  // RENAL / UROLOGY
  // ═══════════════════════════════════════════════════════

  {
    id: 'aki',
    label: 'Acute Kidney Injury (AKI) — KDIGO Staged',
    icd11Code: 'GB60',
    specialty: ['Nephrology', 'General Medicine'],
    requiredFeatureSets: [
      ['elevatedCreatinine'],
      ['oliguria', 'elevatedCreatinine'],
      ['elevatedPotassium', 'oliguria'],
    ],
    supportingFeatures: [
      { feature: 'elevatedCreatinine', weight: 14 },
      { feature: 'oliguria', weight: 7 },
      { feature: 'elevatedPotassium', weight: 8 },
      { feature: 'oedema', weight: 3 },
      { feature: 'nausea', weight: 2 },
      { feature: 'alteredConsciousness', weight: 3 },
    ],
    contradictingFeatures: [],
    hardExclusions: [],
    baseScore: 3,
    minScoreToAppear: 12,
    defaultStatus: 'Uncertain',
    upgradeToSupportedIf: [
      ['elevatedCreatinine', 'oliguria'],
      ['elevatedPotassium', 'elevatedCreatinine'],
    ],
    missingInformation: [
      'Trend serum creatinine vs baseline, urine output documentation',
      'Renal ultrasound (obstruction exclusion)',
      'Urinalysis, fractional excretion of sodium (FENa), nephrotoxin review',
    ],
    rationaleTemplate:
      'Elevated creatinine with oliguria and electrolyte disturbance consistent with KDIGO-staged acute kidney injury. Pre-renal, intrinsic, and post-renal causes require systematic evaluation.',
  },

  // ═══════════════════════════════════════════════════════
  // OB/GYN
  // ═══════════════════════════════════════════════════════

  {
    id: 'ectopic-pregnancy',
    label: 'Ectopic Pregnancy (Ruptured / Unruptured)',
    icd11Code: 'JA01',
    specialty: ['Obstetrics', 'Emergency'],
    requiredFeatureSets: [
      ['amenorrhea', 'pelvicPain'],
      ['vaginalBleeding', 'pelvicPain'],
      ['cervicalMotionTenderness'],
      ['positiveBetaHcg', 'pelvicPain'],
    ],
    supportingFeatures: [
      { feature: 'amenorrhea', weight: 8 },
      { feature: 'pelvicPain', weight: 7 },
      { feature: 'vaginalBleeding', weight: 7 },
      { feature: 'cervicalMotionTenderness', weight: 8 },
      { feature: 'positiveBetaHcg', weight: 12 },
      { feature: 'hypotension', weight: 6 },   // ruptured
      { feature: 'tachycardia', weight: 4 },   // ruptured
    ],
    contradictingFeatures: [
      { feature: 'thunderclapHeadache', weight: -7 },
      { feature: 'productiveCough', weight: -4 },
      { feature: 'murphySign', weight: -4 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 12,
    defaultStatus: 'Supported',
    missingInformation: [
      'Stat quantitative serum beta-hCG',
      'Urgent transvaginal pelvic ultrasound (intrauterine vs extrauterine sac)',
      'Type & screen and urgent OB/GYN consultation',
    ],
    rationaleTemplate:
      'Pelvic pain with amenorrhea, vaginal spotting, and/or cervical motion tenderness in a reproductive-age patient requires emergent exclusion of ectopic pregnancy. Haemodynamic instability indicates rupture.',
  },

  // ═══════════════════════════════════════════════════════
  // ALLERGY / EMERGENCY
  // ═══════════════════════════════════════════════════════

  {
    id: 'anaphylaxis',
    label: 'Anaphylaxis / Acute Severe Hypersensitivity',
    icd11Code: '4A84',
    specialty: ['Allergy', 'Emergency'],
    requiredFeatureSets: [
      ['urticaria', 'dyspnea'],
      ['angioedema', 'dyspnea'],
      ['urticaria', 'hypotension'],
      ['stridor', 'urticaria'],
    ],
    supportingFeatures: [
      { feature: 'urticaria', weight: 10 },
      { feature: 'angioedema', weight: 10 },
      { feature: 'stridor', weight: 8 },
      { feature: 'wheeze', weight: 6 },
      { feature: 'dyspnea', weight: 5 },
      { feature: 'hypotension', weight: 8 },
      { feature: 'tachycardia', weight: 4 },
      { feature: 'hypoxemia', weight: 4 },
    ],
    contradictingFeatures: [
      { feature: 'murphySign', weight: -6 },
      { feature: 'rlqPain', weight: -6 },
      { feature: 'thunderclapHeadache', weight: -6 },
    ],
    hardExclusions: [],
    baseScore: 5,
    minScoreToAppear: 14,
    defaultStatus: 'Supported',
    missingInformation: [
      'Immediate IM Epinephrine 0.5 mg (1:1000) anterolateral thigh',
      'High-flow oxygen and IV access; 500 mL–1L IV normal saline bolus',
      'Serum tryptase at 1–2h (confirms mast cell activation)',
    ],
    rationaleTemplate:
      'Systemic hypersensitivity reaction with urticaria, angioedema, airway compromise, and haemodynamic instability constitutes anaphylaxis — immediate IM epinephrine is lifesaving.',
  },

  // ═══════════════════════════════════════════════════════
  // RESUSCITATION (ESI-1 bypass)
  // ═══════════════════════════════════════════════════════

  {
    id: 'cardiac-arrest-vf',
    label: 'Ventricular Fibrillation / Sudden Cardiac Arrest',
    icd11Code: 'MD80',
    specialty: ['Emergency', 'Critical Care', 'Cardiology'],
    requiredFeatureSets: [
      ['cardiacArrest'],
      ['profoundHypotension', 'profoundHypoxia'],
    ],
    supportingFeatures: [
      { feature: 'cardiacArrest', weight: 50 },
      { feature: 'profoundHypotension', weight: 20 },
      { feature: 'profoundHypoxia', weight: 20 },
    ],
    contradictingFeatures: [],
    hardExclusions: [],
    baseScore: 10,
    minScoreToAppear: 50,
    defaultStatus: 'Supported',
    missingInformation: [
      'Immediate CPR and defibrillation (ACLS protocol)',
      'Emergent airway (BVM/intubation) and IV/IO access',
      'Reversible causes: 4Hs and 4Ts (POCUS-RUSH protocol)',
    ],
    rationaleTemplate:
      'Active cardiac arrest with agonal respirations and profound haemodynamic collapse. ACLS resuscitation protocol takes absolute priority over diagnostic workup.',
  },
];
