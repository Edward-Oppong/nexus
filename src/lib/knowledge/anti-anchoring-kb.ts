// ============================================================
// src/lib/knowledge/anti-anchoring-kb.ts
// Anti-Anchoring & Lethal Mimic Knowledge Base (Pure Data)
//
// All "Must-Not-Miss" lethal mimics and cognitive anchoring
// challenge patterns live here as pure data — zero disease
// if/else logic in the anti-anchoring engine itself.
// ============================================================

export interface MustNotMissKbEntry {
  id: string;
  name: string;
  icd11Code: string;
  category: 'CARDIOVASCULAR' | 'PULMONARY' | 'ABDOMINAL' | 'NEUROLOGICAL' | 'INFECTIOUS';
  presentationTriggers: string[];
  keyExclusionTests: string[];
  catastrophicRisk: string;
}

export interface DiscordantRule {
  ifAnyFinding: string[];
  discordantFinding: string;
  counterArgument: string;
}

export interface MissingHallmarkRule {
  ifNoneFinding: string[];
  missingHallmark: string;
}

export interface AnchoringChallengeKbEntry {
  id: string;
  targetKeywords: string[];
  discordantRules: DiscordantRule[];
  missingHallmarkRules: MissingHallmarkRule[];
  alwaysDiscordant?: Array<{
    discordantFinding: string;
    counterArgument: string;
    missingHallmark?: string;
  }>;
}

export const MUST_NOT_MISS_REGISTRY: MustNotMissKbEntry[] = [
  // Cardiovascular
  {
    id: 'MNM-AORTIC-DISSECTION',
    name: 'Acute Aortic Dissection',
    icd11Code: 'BD50',
    category: 'CARDIOVASCULAR',
    presentationTriggers: ['chest pain', 'back pain', 'tearing', 'ripping', 'syncope', 'hypertension', 'hypotension'],
    keyExclusionTests: ['CT Angiogram of Chest/Abdomen', 'Bilateral Upper Extremity BP Measurement', 'Transthoracic/Transesophageal Echo'],
    catastrophicRisk: '1-2% mortality per hour if untreated; catastrophic aortic rupture or pericardial tamponade.',
  },
  {
    id: 'MNM-PULMONARY-EMBOLISM',
    name: 'Massive / Submassive Pulmonary Embolism',
    icd11Code: 'BB00',
    category: 'PULMONARY',
    presentationTriggers: ['shortness of breath', 'chest pain', 'pleuritic', 'tachycardia', 'hypoxia', 'syncope', 'unilateral leg swelling'],
    keyExclusionTests: ['CT Pulmonary Angiogram', 'D-dimer assay (if low Wells)', 'Lower Extremity Venous Duplex Ultrasound'],
    catastrophicRisk: 'Obstructive shock and sudden cardiac arrest from right ventricular failure.',
  },
  {
    id: 'MNM-TENSION-PNEUMO',
    name: 'Tension Pneumothorax',
    icd11Code: 'CB21',
    category: 'PULMONARY',
    presentationTriggers: ['shortness of breath', 'chest pain', 'hypoxia', 'hypotension', 'absent breath sounds', 'tracheal deviation'],
    keyExclusionTests: ['Immediate Bedside Chest Ultrasound (eFAST)', 'Urgent Needle Thoracostomy', 'Chest Radiograph'],
    catastrophicRisk: 'Rapid hemodynamic collapse secondary to compressed vena cava and reduced venous return.',
  },
  // Abdominal
  {
    id: 'MNM-RUPTURED-AAA',
    name: 'Ruptured Abdominal Aortic Aneurysm',
    icd11Code: 'BD51',
    category: 'CARDIOVASCULAR',
    presentationTriggers: ['abdominal pain', 'back pain', 'flank pain', 'syncope', 'pulsatile abdominal mass', 'hypotension'],
    keyExclusionTests: ['Bedside Aortic Ultrasound', 'CT Angiogram of Abdomen & Pelvis'],
    catastrophicRisk: 'Exsanguinating hemorrhage; >80% mortality if diagnosis is delayed.',
  },
  {
    id: 'MNM-ECTOPIC-PREG',
    name: 'Ruptured Ectopic Pregnancy',
    icd11Code: 'JA01',
    category: 'ABDOMINAL',
    presentationTriggers: ['abdominal pain', 'pelvic pain', 'vaginal bleeding', 'syncope', 'amenorrhea', 'dizziness'],
    keyExclusionTests: ['Serum or Urine Quantitative beta-hCG', 'Transvaginal Pelvic Ultrasound'],
    catastrophicRisk: 'Hemorrhagic shock and maternal death from tubal rupture in reproductive-age females.',
  },
  {
    id: 'MNM-MESENTERIC-ISCHEMIA',
    name: 'Acute Mesenteric Ischemia',
    icd11Code: 'BD70',
    category: 'ABDOMINAL',
    presentationTriggers: ['abdominal pain', 'pain out of proportion', 'nausea', 'vomiting', 'diarrhea', 'atrial fibrillation', 'metabolic acidosis'],
    keyExclusionTests: ['CT Mesenteric Angiography', 'Serum Lactate', 'Blood Gas'],
    catastrophicRisk: 'Extensive bowel infarction, perforation, septic shock, and multi-organ failure.',
  },
  // Neurological & Infectious
  {
    id: 'MNM-SAH',
    name: 'Subarachnoid Hemorrhage (Aneurysmal)',
    icd11Code: '8B00',
    category: 'NEUROLOGICAL',
    presentationTriggers: ['headache', 'thunderclap', 'worst headache of life', 'neck stiffness', 'syncope', 'vomiting', 'photophobia'],
    keyExclusionTests: ['Non-contrast Head CT (within 6 hrs)', 'Lumbar Puncture (spectrophotometry/xanthochromia)', 'CT Angiography of Head'],
    catastrophicRisk: 'High initial rebleeding mortality (50%), vasospasm, and permanent neurological devastation.',
  },
  {
    id: 'MNM-MENINGITIS',
    name: 'Bacterial Meningitis',
    icd11Code: '1D01',
    category: 'INFECTIOUS',
    presentationTriggers: ['fever', 'headache', 'neck stiffness', 'altered mental status', 'petechial rash', 'photophobia'],
    keyExclusionTests: ['Lumbar Puncture with CSF Gram Stain & Culture', 'Blood Cultures x 2', 'Immediate Empiric IV Antibiotics & Dexamethasone'],
    catastrophicRisk: 'Irreversible brain damage, cerebral edema, herniation, or death within hours of onset.',
  },
  {
    id: 'MNM-NECROTIZING-FASCIITIS',
    name: 'Necrotizing Soft Tissue Infection',
    icd11Code: '1B90',
    category: 'INFECTIOUS',
    presentationTriggers: ['severe pain', 'pain out of proportion', 'skin erythema', 'bullae', 'crepitus', 'fever', 'hypotension'],
    keyExclusionTests: ['Urgent Surgical Exploration / Finger Test', 'CT with IV Contrast', 'LRINEC Score'],
    catastrophicRisk: 'Fulminant septic shock and death without emergency surgical debridement.',
  },
];

export const ANCHORING_CHALLENGE_KB: AnchoringChallengeKbEntry[] = [
  {
    id: 'ANCHOR-RESPIRATORY-INFECTION',
    targetKeywords: ['pneumonia', 'bronchitis'],
    discordantRules: [
      {
        ifAnyFinding: ['pleuritic', 'sudden onset', 'leg swelling'],
        discordantFinding: 'Pleuritic chest pain with sudden onset is atypical for uncomplicated viral bronchitis.',
        counterArgument: 'Consider Pulmonary Embolism — acute tachypnea and hypoxia cannot be safely attributed to infection without checking D-dimer or Wells score.',
      },
    ],
    missingHallmarkRules: [
      {
        ifNoneFinding: ['fever', 'productive cough', 'crackles'],
        missingHallmark: 'Absence of documented fever or auscultatory rales weakens pure bacterial pneumonia hypothesis.',
      },
    ],
  },
  {
    id: 'ANCHOR-APPENDICITIS',
    targetKeywords: ['appendicitis'],
    discordantRules: [
      {
        ifAnyFinding: ['flank', 'hematuria', 'cva tenderness'],
        discordantFinding: 'Radiation to flank or urinary symptoms point towards nephrolithiasis or pyelonephritis.',
        counterArgument: 'Consider Renal Colic or Right-sided Diverticulitis — pain localization and absence of peritoneal signs demand cross-sectional imaging.',
      },
    ],
    missingHallmarkRules: [
      {
        ifNoneFinding: ['mcburney', 'rebound', 'leukocytosis'],
        missingHallmark: 'Absence of focal RLQ peritoneal signs or confirmed leukocytosis requires cautious observation before laparoscopy.',
      },
    ],
  },
  {
    id: 'ANCHOR-BENIGN-CHEST',
    targetKeywords: ['gerd', 'musculoskeletal', 'costochondritis'],
    discordantRules: [],
    missingHallmarkRules: [],
    alwaysDiscordant: [
      {
        discordantFinding: 'Any new acute chest, epigastric, or back discomfort in adults carries lethal vascular risk.',
        counterArgument: 'Never diagnose GERD or Costochondritis as a primary diagnosis of exclusion until ACS, Aortic Dissection, and PE have been definitively eliminated with ECG and cardiac biomarkers.',
        missingHallmark: 'Relief with antacids does not rule out acute myocardial ischemia.',
      },
    ],
  },
  {
    id: 'ANCHOR-BENIGN-HEADACHE',
    targetKeywords: ['migraine', 'tension headache', 'benign headache'],
    discordantRules: [
      {
        ifAnyFinding: ['thunderclap', 'worst headache', 'neck stiffness', 'nuchal rigidity', 'fever', 'photophobia'],
        discordantFinding: 'Sudden maximal-intensity onset, meningismus, or fever is discordant with benign primary headache.',
        counterArgument: 'Exclude Subarachnoid Hemorrhage and Bacterial Meningitis before attributing acute headache to migraine or tension.',
      },
    ],
    missingHallmarkRules: [],
  },
];
