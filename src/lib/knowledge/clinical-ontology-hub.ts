// ============================================================
// src/lib/knowledge/clinical-ontology-hub.ts
// Universal Clinical Terminology & Multi-Ontology Interoperability Hub
//
// Unifies and provides cross-standard lookups across the core international
// medical ontologies:
//  1. LOINC    — Logical Observation Identifiers Names and Codes (Vitals, Labs, Diagnostics)
//  2. SNOMED CT — Systematized Nomenclature of Medicine (Clinical Findings, Anatomy, Signs)
//  3. RxNorm   — Standardized Clinical Drug Nomenclature & RxCUI Indexing
//  4. WHO ATC  — Anatomical Therapeutic Chemical Classification (Pharmacological Classes)
//  5. HPO      — Human Phenotype Ontology (Phenotypes & Multi-system Syndromic Abnormalities)
//  6. Orphanet — Rare Disease Nomenclature & Orphanet Ontology (ORPHA codes)
//  7. MeSH     — Medical Subject Headings (PubMed Evidence & Guideline Indexing)
//  8. WHO ICD-11 — International Classification of Diseases (11th Revision MMS)
// ============================================================

import { lookupIcd11Concept, Icd11DiagnosticConcept } from './icd11-ontology';

// ── Standard FHIR & Terminology System URIs ─────────────────
export const TERMINOLOGY_SYSTEMS = {
  LOINC: 'http://loinc.org',
  SNOMED_CT: 'http://snomed.info/sct',
  ICD11_MMS: 'http://id.who.int/icd/release/11/mms',
  RXNORM: 'http://www.nlm.nih.gov/research/umls/rxnorm',
  WHO_ATC: 'http://www.whocc.no/atc',
  HPO: 'http://human-phenotype-ontology.org',
  ORPHANET: 'http://www.orpha.net',
  MESH: 'https://www.ncbi.nlm.nih.gov/mesh',
} as const;

// ── 1. LOINC Concept Definitions ─────────────────────────────
export interface LoincConcept {
  code: string;
  display: string;
  category: 'vital-signs' | 'laboratory' | 'cardiovascular' | 'imaging' | 'microbiology';
  commonUnits?: string;
  referenceRangeText?: string;
  synonyms: string[];
}

export const LOINC_REGISTRY: Record<string, LoincConcept> = {
  // ── Vital Signs ──
  '8480-6': {
    code: '8480-6',
    display: 'Systolic blood pressure',
    category: 'vital-signs',
    commonUnits: 'mmHg',
    referenceRangeText: '90 - 120 mmHg',
    synonyms: ['sbp', 'systolic', 'systolic bp', 'blood pressure systolic'],
  },
  '8462-4': {
    code: '8462-4',
    display: 'Diastolic blood pressure',
    category: 'vital-signs',
    commonUnits: 'mmHg',
    referenceRangeText: '60 - 80 mmHg',
    synonyms: ['dbp', 'diastolic', 'diastolic bp', 'blood pressure diastolic'],
  },
  '8478-0': {
    code: '8478-0',
    display: 'Mean arterial pressure',
    category: 'vital-signs',
    commonUnits: 'mmHg',
    referenceRangeText: '70 - 105 mmHg',
    synonyms: ['map', 'mean arterial pressure'],
  },
  '8867-4': {
    code: '8867-4',
    display: 'Heart rate',
    category: 'vital-signs',
    commonUnits: 'beats/min',
    referenceRangeText: '60 - 100 beats/min',
    synonyms: ['hr', 'pulse', 'heart rate', 'cardiac rate'],
  },
  '9279-1': {
    code: '9279-1',
    display: 'Respiratory rate',
    category: 'vital-signs',
    commonUnits: 'breaths/min',
    referenceRangeText: '12 - 20 breaths/min',
    synonyms: ['rr', 'resp rate', 'respiratory rate', 'breathing rate'],
  },
  '8310-5': {
    code: '8310-5',
    display: 'Body temperature',
    category: 'vital-signs',
    commonUnits: '°C',
    referenceRangeText: '36.5 - 37.5 °C',
    synonyms: ['temp', 'temperature', 'body temperature', 'core temp'],
  },
  '2708-6': {
    code: '2708-6',
    display: 'Oxygen saturation in Arterial blood by Pulse oximetry',
    category: 'vital-signs',
    commonUnits: '%',
    referenceRangeText: '95 - 100 %',
    synonyms: ['spo2', 'o2 sat', 'oxygen saturation', 'pulse oximetry', 'sao2'],
  },
  '29463-7': {
    code: '29463-7',
    display: 'Body weight',
    category: 'vital-signs',
    commonUnits: 'kg',
    synonyms: ['weight', 'body weight', 'wt'],
  },
  '8302-2': {
    code: '8302-2',
    display: 'Body height',
    category: 'vital-signs',
    commonUnits: 'cm',
    synonyms: ['height', 'body height', 'ht'],
  },
  '9269-2': {
    code: '9269-2',
    display: 'Glasgow coma score total',
    category: 'vital-signs',
    referenceRangeText: '15 / 15',
    synonyms: ['gcs', 'glasgow coma scale', 'glasgow coma score'],
  },

  // ── Core Laboratory Tests ──
  '26464-8': {
    code: '26464-8',
    display: 'Leukocytes [#/volume] in Blood',
    category: 'laboratory',
    commonUnits: '10^9/L',
    referenceRangeText: '4.0 - 11.0 10^9/L',
    synonyms: ['wbc', 'white blood cell count', 'leukocyte count', 'white count'],
  },
  '718-7': {
    code: '718-7',
    display: 'Hemoglobin [Mass/volume] in Blood',
    category: 'laboratory',
    commonUnits: 'g/dL',
    referenceRangeText: '12.0 - 17.5 g/dL',
    synonyms: ['hb', 'hemoglobin', 'haemoglobin', 'hgb'],
  },
  '777-3': {
    code: '777-3',
    display: 'Platelets [#/volume] in Blood',
    category: 'laboratory',
    commonUnits: '10^9/L',
    referenceRangeText: '150 - 450 10^9/L',
    synonyms: ['plt', 'platelets', 'platelet count', 'thrombocytes'],
  },
  '2160-0': {
    code: '2160-0',
    display: 'Creatinine [Mass/volume] in Serum or Plasma',
    category: 'laboratory',
    commonUnits: 'mg/dL',
    referenceRangeText: '0.6 - 1.2 mg/dL',
    synonyms: ['creatinine', 'cr', 'serum creatinine', 'creat'],
  },
  '3094-0': {
    code: '3094-0',
    display: 'Urea nitrogen [Mass/volume] in Serum or Plasma',
    category: 'laboratory',
    commonUnits: 'mg/dL',
    referenceRangeText: '7 - 20 mg/dL',
    synonyms: ['bun', 'urea nitrogen', 'blood urea nitrogen'],
  },
  '2823-3': {
    code: '2823-3',
    display: 'Potassium [Moles/volume] in Serum or Plasma',
    category: 'laboratory',
    commonUnits: 'mmol/L',
    referenceRangeText: '3.5 - 5.0 mmol/L',
    synonyms: ['k', 'potassium', 'serum potassium'],
  },
  '2951-2': {
    code: '2951-2',
    display: 'Sodium [Moles/volume] in Serum or Plasma',
    category: 'laboratory',
    commonUnits: 'mmol/L',
    referenceRangeText: '135 - 145 mmol/L',
    synonyms: ['na', 'sodium', 'serum sodium'],
  },
  '1988-1': {
    code: '1988-1',
    display: 'C reactive protein [Mass/volume] in Serum or Plasma',
    category: 'laboratory',
    commonUnits: 'mg/L',
    referenceRangeText: '< 5.0 mg/L',
    synonyms: ['crp', 'c-reactive protein', 'c reactive protein'],
  },
  '33959-8': {
    code: '33959-8',
    display: 'Procalcitonin [Mass/volume] in Serum or Plasma',
    category: 'laboratory',
    commonUnits: 'ng/mL',
    referenceRangeText: '< 0.1 ng/mL',
    synonyms: ['pct', 'procalcitonin'],
  },
  '48642-3': {
    code: '48642-3',
    display: 'Troponin T.cardiac [Mass/volume] in Serum or Plasma',
    category: 'laboratory',
    commonUnits: 'ng/L',
    referenceRangeText: '< 14 ng/L',
    synonyms: ['troponin', 'trop', 'hs-cTNT', 'cardiac troponin', 'high-sensitivity troponin'],
  },
  '34714-6': {
    code: '34714-6',
    display: 'D-dimer [Mass/volume] in Platelet poor plasma',
    category: 'laboratory',
    commonUnits: 'ng/mL',
    referenceRangeText: '< 500 ng/mL FEU',
    synonyms: ['d-dimer', 'ddimer', 'fibrin degradation product'],
  },
  '2524-7': {
    code: '2524-7',
    display: 'Lactate [Moles/volume] in Blood',
    category: 'laboratory',
    commonUnits: 'mmol/L',
    referenceRangeText: '0.5 - 2.0 mmol/L',
    synonyms: ['lactate', 'lactic acid', 'blood lactate'],
  },
  '24357-6': {
    code: '24357-6',
    display: 'Urinalysis macro (dipstick) panel - Urine',
    category: 'laboratory',
    synonyms: ['urinalysis', 'urine dipstick', 'ua'],
  },
  '600-7': {
    code: '600-7',
    display: 'Microorganisms identified in Blood by Culture',
    category: 'microbiology',
    synonyms: ['blood culture', 'bcx', 'blood cultures'],
  },

  // ── Cardiovascular & Imaging Diagnostics ──
  '11524-6': {
    code: '11524-6',
    display: 'EKG study (12 lead ECG)',
    category: 'cardiovascular',
    synonyms: ['ecg', 'ekg', '12-lead ecg', '12 lead ekg', 'electrocardiogram'],
  },
  '18053-9': {
    code: '18053-9',
    display: 'Transthoracic echocardiogram (TTE)',
    category: 'cardiovascular',
    synonyms: ['tte', 'echo', 'echocardiogram', 'cardiac ultrasound'],
  },
  '38269-7': {
    code: '38269-7',
    display: 'DX Chest AP view (Chest X-ray)',
    category: 'imaging',
    synonyms: ['cxr', 'chest x-ray', 'chest radiograph', 'plain film chest'],
  },
  '30743-9': {
    code: '30743-9',
    display: 'CT Angiography, Chest (CTPA - Pulmonary Embolism protocol)',
    category: 'imaging',
    synonyms: ['ctpa', 'ct pulmonary angiogram', 'ct pe protocol', 'chest ct angiography'],
  },
  '24725-4': {
    code: '24725-4',
    display: 'CT Abdomen and Pelvis with IV contrast',
    category: 'imaging',
    synonyms: ['ct abdomen', 'ct abd pelvis', 'abdominal ct scan'],
  },
  '24727-0': {
    code: '24727-0',
    display: 'CT Head / Brain without contrast',
    category: 'imaging',
    synonyms: ['ct head', 'ct brain', 'non-contrast head ct', 'ncct head'],
  },
  '95304-2': {
    code: '95304-2',
    display: 'Focused cardiac and lung point of care ultrasound (POCUS)',
    category: 'imaging',
    synonyms: ['pocus', 'bedside ultrasound', 'point of care ultrasound', 'lung ultrasound'],
  },
};

// ── 2. SNOMED CT Clinical Findings & Physical Signs ───────────
export interface SnomedFindingConcept {
  code: string;
  display: string;
  category: 'finding' | 'sign' | 'symptom' | 'disorder';
  hpoCode?: string;
  synonyms: string[];
}

export const SNOMED_FINDINGS_REGISTRY: Record<string, SnomedFindingConcept> = {
  '386661006': {
    code: '386661006',
    display: 'Fever (finding)',
    category: 'finding',
    hpoCode: 'HP:0001945',
    synonyms: ['fever', 'pyrexia', 'febrile', 'hyperthermia', 'elevated temperature'],
  },
  '267036007': {
    code: '267036007',
    display: 'Dyspnea (finding)',
    category: 'finding',
    hpoCode: 'HP:0002094',
    synonyms: ['dyspnea', 'shortness of breath', 'breathlessness', 'sob', 'difficulty breathing'],
  },
  '49727002': {
    code: '49727002',
    display: 'Cough (finding)',
    category: 'finding',
    hpoCode: 'HP:0012735',
    synonyms: ['cough', 'productive cough', 'dry cough', 'purulent sputum', 'coughing'],
  },
  '29857009': {
    code: '29857009',
    display: 'Chest pain (finding)',
    category: 'finding',
    hpoCode: 'HP:0100749',
    synonyms: ['chest pain', 'angina', 'anginal pain', 'substernal chest pain', 'precordial pain'],
  },
  '21522001': {
    code: '21522001',
    display: 'Abdominal pain (finding)',
    category: 'finding',
    hpoCode: 'HP:0002027',
    synonyms: ['abdominal pain', 'acute abdomen', 'stomach ache', 'peritoneal pain'],
  },
  '89362005': {
    code: '89362005',
    display: 'Tachycardia (finding)',
    category: 'finding',
    hpoCode: 'HP:0001649',
    synonyms: ['tachycardia', 'elevated heart rate', 'rapid pulse', 'tachycardic'],
  },
  '271825005': {
    code: '271825005',
    display: 'Tachypnea (finding)',
    category: 'finding',
    hpoCode: 'HP:0002789',
    synonyms: ['tachypnea', 'rapid breathing', 'tachypneic', 'hyperventilation'],
  },
  '418107008': {
    code: '418107008',
    display: 'Wheezing (finding)',
    category: 'sign',
    hpoCode: 'HP:0030828',
    synonyms: ['wheeze', 'wheezing', 'expiratory wheeze', 'bronchospasm'],
  },
  '12529006': {
    code: '12529006',
    display: 'Rhonchi / crackles on auscultation (finding)',
    category: 'sign',
    hpoCode: 'HP:0002110',
    synonyms: ['crackles', 'crepitations', 'rhonchi', 'rales', 'basal crackles', 'coarse crackles'],
  },
  '28385000': {
    code: '28385000',
    display: 'Stridor (finding)',
    category: 'sign',
    hpoCode: 'HP:0010307',
    synonyms: ['stridor', 'inspiratory stridor', 'upper airway obstruction sound'],
  },
  '64859006': {
    code: '64859006',
    display: 'Cyanosis (finding)',
    category: 'sign',
    hpoCode: 'HP:0000961',
    synonyms: ['cyanosis', 'peripheral cyanosis', 'central cyanosis', 'blue lips'],
  },
  '271795006': {
    code: '271795006',
    display: 'Jaundice (finding)',
    category: 'sign',
    hpoCode: 'HP:0000952',
    synonyms: ['jaundice', 'icterus', 'scleral icterus', 'hyperbilirubinemia signs'],
  },
  '409586006': {
    code: '409586006',
    display: 'Peripheral edema (finding)',
    category: 'sign',
    hpoCode: 'HP:0000969',
    synonyms: ['peripheral edema', 'leg edema', 'ankle swelling', 'pitting edema', 'bilateral edema'],
  },
  '48724000': {
    code: '48724000',
    display: 'Cardiac murmur (finding)',
    category: 'sign',
    hpoCode: 'HP:0030148',
    synonyms: ['murmur', 'heart murmur', 'systolic murmur', 'diastolic murmur', 'regurgitant murmur'],
  },
  '271594007': {
    code: '271594007',
    display: 'Syncope (finding)',
    category: 'finding',
    hpoCode: 'HP:0001279',
    synonyms: ['syncope', 'fainting', 'blackout', 'loss of consciousness', 'vasovagal'],
  },
  '130987000': {
    code: '130987000',
    display: 'Acute confusion (finding)',
    category: 'finding',
    hpoCode: 'HP:0001289',
    synonyms: ['delirium', 'confusion', 'acute confusional state', 'altered mental status', 'disoriented'],
  },
  '422400008': {
    code: '422400008',
    display: 'Vomiting (finding)',
    category: 'finding',
    hpoCode: 'HP:0002013',
    synonyms: ['vomiting', 'emesis', 'throwing up', 'vomited'],
  },
  '422587007': {
    code: '422587007',
    display: 'Nausea (finding)',
    category: 'finding',
    hpoCode: 'HP:0002018',
    synonyms: ['nausea', 'feeling sick', 'queasy'],
  },
  '62315008': {
    code: '62315008',
    display: 'Diarrhea (finding)',
    category: 'finding',
    hpoCode: 'HP:0002014',
    synonyms: ['diarrhea', 'diarrhoea', 'loose stools', 'watery stool'],
  },
  '25064002': {
    code: '25064002',
    display: 'Headache (finding)',
    category: 'finding',
    hpoCode: 'HP:0002315',
    synonyms: ['headache', 'cephalalgia', 'cranial pain', 'migraine'],
  },
  '878820003': {
    code: '878820003',
    display: 'Tenderness at McBurney point (finding)',
    category: 'sign',
    synonyms: ['mcburney sign', 'right lower quadrant tenderness', 'rlq tenderness', 'mcburney point tenderness'],
  },
  '86223008': {
    code: '86223008',
    display: 'Involuntary guarding (finding)',
    category: 'sign',
    synonyms: ['guarding', 'abdominal guarding', 'muscular rigidity', 'peritoneal guarding'],
  },
  '58189003': {
    code: '58189003',
    display: 'Rebound tenderness (finding)',
    category: 'sign',
    synonyms: ['rebound tenderness', 'blumberg sign', 'peritoneal rebound'],
  },
  '78680009': {
    code: '78680009',
    display: 'Diaphoresis (finding)',
    category: 'sign',
    hpoCode: 'HP:0000975',
    synonyms: ['diaphoresis', 'profuse sweating', 'cold sweats', 'drenching sweats'],
  },
};

// ── 3. RxNorm & WHO ATC Medication Registry ───────────────────
export interface MedicationConcept {
  rxCui: string;
  atcCode: string;
  name: string;
  drugClass: string;
  synonyms: string[];
}

export const MEDICATION_REGISTRY: Record<string, MedicationConcept> = {
  amoxicillin: {
    rxCui: '723',
    atcCode: 'J01CA04',
    name: 'Amoxicillin',
    drugClass: 'Aminopenicillin',
    synonyms: ['amox', 'amoxil', 'amoxicilline'],
  },
  ampicillin: {
    rxCui: '798',
    atcCode: 'J01CA01',
    name: 'Ampicillin',
    drugClass: 'Aminopenicillin',
    synonyms: ['amp', 'principen'],
  },
  'piperacillin-tazobactam': {
    rxCui: '351336',
    atcCode: 'J01CR05',
    name: 'Piperacillin / Tazobactam',
    drugClass: 'Extended-spectrum Ureidopenicillin',
    synonyms: ['zosyn', 'pip-tazo', 'tazocin', 'piperacillin and tazobactam'],
  },
  cefazolin: {
    rxCui: '2180',
    atcCode: 'J01DB04',
    name: 'Cefazolin',
    drugClass: '1st Generation Cephalosporin',
    synonyms: ['ancef', 'kefzol'],
  },
  ceftriaxone: {
    rxCui: '2193',
    atcCode: 'J01DD04',
    name: 'Ceftriaxone',
    drugClass: '3rd Generation Cephalosporin',
    synonyms: ['rocephin', 'ceftriaxon'],
  },
  cefepime: {
    rxCui: '2194',
    atcCode: 'J01DE01',
    name: 'Cefepime',
    drugClass: '4th Generation Cephalosporin',
    synonyms: ['maxipime'],
  },
  meropenem: {
    rxCui: '3008',
    atcCode: 'J01DH02',
    name: 'Meropenem',
    drugClass: 'Carbapenem',
    synonyms: ['merrem'],
  },
  vancomycin: {
    rxCui: '11124',
    atcCode: 'J01XA01',
    name: 'Vancomycin',
    drugClass: 'Glycopeptide Antibiotic',
    synonyms: ['vancocin', 'vanc'],
  },
  azithromycin: {
    rxCui: '18631',
    atcCode: 'J01FA10',
    name: 'Azithromycin',
    drugClass: 'Macrolide Antibiotic',
    synonyms: ['zithromax', 'z-pak'],
  },
  levofloxacin: {
    rxCui: '82122',
    atcCode: 'J01MA12',
    name: 'Levofloxacin',
    drugClass: 'Fluoroquinolone Antibiotic',
    synonyms: ['levaquin'],
  },
  metronidazole: {
    rxCui: '6922',
    atcCode: 'J01XD01',
    name: 'Metronidazole',
    drugClass: 'Nitroimidazole Antibiotic',
    synonyms: ['flagyl'],
  },
  lisinopril: {
    rxCui: '29046',
    atcCode: 'C09AA03',
    name: 'Lisinopril',
    drugClass: 'ACE Inhibitor',
    synonyms: ['zestril', 'prinivil'],
  },
  metoprolol: {
    rxCui: '6918',
    atcCode: 'C07AB02',
    name: 'Metoprolol',
    drugClass: 'Beta-1 Adrenergic Blocker',
    synonyms: ['lopressor', 'toprol', 'toprol-xl'],
  },
  furosemide: {
    rxCui: '4603',
    atcCode: 'C03CA01',
    name: 'Furosemide',
    drugClass: 'Loop Diuretic',
    synonyms: ['lasix'],
  },
  aspirin: {
    rxCui: '1191',
    atcCode: 'B01AC06',
    name: 'Aspirin',
    drugClass: 'Antiplatelet / Salicylate',
    synonyms: ['acetylsalicylic acid', 'asa', 'ecotrin'],
  },
  enoxaparin: {
    rxCui: '67108',
    atcCode: 'B01AB05',
    name: 'Enoxaparin',
    drugClass: 'Low Molecular Weight Heparin',
    synonyms: ['lovenox', 'clexane'],
  },
  salbutamol: {
    rxCui: '435',
    atcCode: 'R03AC02',
    name: 'Albuterol / Salbutamol',
    drugClass: 'Short-acting Beta-2 Agonist',
    synonyms: ['albuterol', 'proair', 'ventolin', 'proventil'],
  },
};

// ── 4. Orphanet & Rare Disease Registry ───────────────────────
export interface OrphanetConcept {
  orphaCode: string;
  title: string;
  synonyms: string[];
  organSystem: string;
}

export const ORPHANET_REGISTRY: Record<string, OrphanetConcept> = {
  '801': {
    orphaCode: 'ORPHA:801',
    title: 'Takotsubo cardiomyopathy',
    organSystem: 'Cardiovascular',
    synonyms: ['Broken heart syndrome', 'Stress-induced cardiomyopathy', 'Apical ballooning syndrome'],
  },
  '33': {
    orphaCode: 'ORPHA:33',
    title: 'Systemic amyloidosis',
    organSystem: 'Multisystem',
    synonyms: ['AL amyloidosis', 'ATTR amyloidosis'],
  },
  '536': {
    orphaCode: 'ORPHA:536',
    title: 'Systemic sclerosis',
    organSystem: 'Immunology',
    synonyms: ['Scleroderma', 'CREST syndrome'],
  },
  '791': {
    orphaCode: 'ORPHA:791',
    title: 'Idiopathic pulmonary arterial hypertension',
    organSystem: 'Respiratory',
    synonyms: ['PAH', 'Primary pulmonary hypertension'],
  },
  '217': {
    orphaCode: 'ORPHA:217',
    title: 'Cystic fibrosis',
    organSystem: 'Respiratory',
    synonyms: ['Mucoviscidosis'],
  },
  '182098': {
    orphaCode: 'ORPHA:182098',
    title: 'Brugada syndrome',
    organSystem: 'Cardiovascular',
    synonyms: ['Sudden unexplained nocturnal death syndrome'],
  },
};

// ── 5. MeSH / PubMed Descriptors Registry ─────────────────────
export interface MeshConcept {
  descriptorUi: string;
  heading: string;
  treeNumbers: string[];
}

export const MESH_REGISTRY: Record<string, MeshConcept> = {
  pneumonia: { descriptorUi: 'D011014', heading: 'Pneumonia', treeNumbers: ['C08.381.677'] },
  ards: { descriptorUi: 'D012128', heading: 'Respiratory Distress Syndrome', treeNumbers: ['C08.381.840'] },
  pe: { descriptorUi: 'D011655', heading: 'Pulmonary Embolism', treeNumbers: ['C14.907.728'] },
  mi: { descriptorUi: 'D009203', heading: 'Myocardial Infarction', treeNumbers: ['C14.280.647'] },
  sepsis: { descriptorUi: 'D018805', heading: 'Sepsis', treeNumbers: ['C01.748.810'] },
  asthma: { descriptorUi: 'D001249', heading: 'Asthma', treeNumbers: ['C08.127.108'] },
  copd: { descriptorUi: 'D029424', heading: 'Pulmonary Disease, Chronic Obstructive', treeNumbers: ['C08.381.495'] },
  appendicitis: { descriptorUi: 'D001064', heading: 'Appendicitis', treeNumbers: ['C06.405.117'] },
  endocarditis: { descriptorUi: 'D004696', heading: 'Endocarditis', treeNumbers: ['C14.280.282'] },
  heart_failure: { descriptorUi: 'D006333', heading: 'Heart Failure', treeNumbers: ['C14.280.434'] },
};

// ── In-Memory Fast Lookup Indices ─────────────────────────────
const LOINC_BY_TERM = new Map<string, LoincConcept>();
const SNOMED_BY_TERM = new Map<string, SnomedFindingConcept>();
const RXNORM_BY_TERM = new Map<string, MedicationConcept>();
const ORPHANET_BY_TERM = new Map<string, OrphanetConcept>();

// Initialize search indices
Object.values(LOINC_REGISTRY).forEach((concept) => {
  LOINC_BY_TERM.set(concept.display.toLowerCase(), concept);
  concept.synonyms.forEach((syn) => LOINC_BY_TERM.set(syn.toLowerCase(), concept));
});

Object.values(SNOMED_FINDINGS_REGISTRY).forEach((concept) => {
  SNOMED_BY_TERM.set(concept.display.toLowerCase(), concept);
  concept.synonyms.forEach((syn) => SNOMED_BY_TERM.set(syn.toLowerCase(), concept));
});

Object.values(MEDICATION_REGISTRY).forEach((concept) => {
  RXNORM_BY_TERM.set(concept.name.toLowerCase(), concept);
  concept.synonyms.forEach((syn) => RXNORM_BY_TERM.set(syn.toLowerCase(), concept));
});

Object.values(ORPHANET_REGISTRY).forEach((concept) => {
  ORPHANET_BY_TERM.set(concept.title.toLowerCase(), concept);
  concept.synonyms.forEach((syn) => ORPHANET_BY_TERM.set(syn.toLowerCase(), concept));
});

// ── Public Lookup API ──────────────────────────────────────────

/**
 * Resolves any clinical parameter or lab test into its canonical LOINC concept.
 */
export function lookupLoincConcept(term: string): LoincConcept | null {
  const clean = term.trim().toLowerCase();
  if (LOINC_BY_TERM.has(clean)) return LOINC_BY_TERM.get(clean)!;

  // Substring match
  for (const [key, concept] of LOINC_BY_TERM.entries()) {
    if (clean.includes(key) || key.includes(clean)) {
      return concept;
    }
  }
  return null;
}

/**
 * Resolves any clinical sign, symptom, or finding into its canonical SNOMED CT concept.
 */
export function lookupSnomedFinding(term: string): SnomedFindingConcept | null {
  const clean = term.trim().toLowerCase();
  if (SNOMED_BY_TERM.has(clean)) return SNOMED_BY_TERM.get(clean)!;

  // Substring match
  for (const [key, concept] of SNOMED_BY_TERM.entries()) {
    if (clean.includes(key) || key.includes(clean)) {
      return concept;
    }
  }
  return null;
}

/**
 * Resolves any medication name into its canonical RxNorm RxCUI & WHO ATC code.
 */
export function lookupRxNormDrug(drugName: string): MedicationConcept | null {
  const clean = drugName.trim().toLowerCase();
  if (RXNORM_BY_TERM.has(clean)) return RXNORM_BY_TERM.get(clean)!;

  for (const [key, concept] of RXNORM_BY_TERM.entries()) {
    if (clean.includes(key) || key.includes(clean)) {
      return concept;
    }
  }
  return null;
}

/**
 * Resolves a condition label into Orphanet rare disease nomenclature if applicable.
 */
export function lookupOrphanetConcept(title: string): OrphanetConcept | null {
  const clean = title.trim().toLowerCase();
  if (ORPHANET_BY_TERM.has(clean)) return ORPHANET_BY_TERM.get(clean)!;

  for (const [key, concept] of ORPHANET_BY_TERM.entries()) {
    if (clean.includes(key) || key.includes(clean)) {
      return concept;
    }
  }
  return null;
}

/**
 * Resolves a clinical topic into its PubMed MeSH descriptor for bibliographic retrieval.
 */
export function lookupMeshDescriptor(topic: string): MeshConcept | null {
  const clean = topic.trim().toLowerCase();
  for (const [key, concept] of Object.entries(MESH_REGISTRY)) {
    if (clean.includes(key) || concept.heading.toLowerCase().includes(clean)) {
      return concept;
    }
  }
  return null;
}

/**
 * Resolves an arbitrary clinical concept across ALL ontologies simultaneously.
 * Returns a unified multi-ontology profile with cross-mapped codes.
 */
export interface UnifiedOntologyProfile {
  rawTerm: string;
  icd11?: Icd11DiagnosticConcept;
  snomedCt?: SnomedFindingConcept;
  loinc?: LoincConcept;
  rxNorm?: MedicationConcept;
  orphanet?: OrphanetConcept;
  mesh?: MeshConcept;
  primaryCodingSystem: string;
}

export function resolveMultiOntologyProfile(term: string): UnifiedOntologyProfile {
  const icd11 = lookupIcd11Concept(term) || undefined;
  const snomedCt = lookupSnomedFinding(term) || undefined;
  const loinc = lookupLoincConcept(term) || undefined;
  const rxNorm = lookupRxNormDrug(term) || undefined;
  const orphanet = lookupOrphanetConcept(term) || undefined;
  const mesh = lookupMeshDescriptor(term) || undefined;

  let primaryCodingSystem = 'Custom / Unclassified';
  if (icd11) primaryCodingSystem = 'WHO ICD-11';
  else if (loinc) primaryCodingSystem = 'LOINC';
  else if (snomedCt) primaryCodingSystem = 'SNOMED CT';
  else if (rxNorm) primaryCodingSystem = 'RxNorm / ATC';
  else if (orphanet) primaryCodingSystem = 'Orphanet';

  return {
    rawTerm: term,
    icd11,
    snomedCt,
    loinc,
    rxNorm,
    orphanet,
    mesh,
    primaryCodingSystem,
  };
}
