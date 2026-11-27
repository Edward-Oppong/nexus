// ============================================================
// scripts/stress_test_15_per_feature.ts
// 120-Case New Differential Diagnosis Stress Test
// 15 brand-new cases across each of 8 clinical feature domains:
//   1. Cardiovascular (15)
//   2. Pulmonary / Respiratory (15)
//   3. Gastrointestinal / Abdominal (15)
//   4. Neurological (15)
//   5. Infectious Disease & Sepsis (15)
//   6. Renal & Endocrine / Metabolic (15)
//   7. OB/GYN, Allergy & Resuscitation (15)
//   8. Negation & Overlapping-Feature Traps (15)
// ============================================================

import { ClinicalSanitizer } from '../src/lib/knowledge/clinical-sanitizer';
import { AutonomousClinicalProvider, ReasoningInput } from '../src/lib/intelligence/reasoning-provider';
import { AntiAnchoringEngine } from '../src/lib/intelligence/anti-anchoring-engine';

interface DomainTestCase {
  id: string;
  domain: string;
  age: number;
  gender: 'male' | 'female';
  presentation: string;
  labs?: Array<{ testName: string; value: string; status: string; interpretation: string }>;
  expectedTargets: string[];
  forbidden?: string[];
}

const COHORT: DomainTestCase[] = [
  // ═══════════════════════════════════════════════════════════
  // 1. CARDIOVASCULAR (15 cases)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'CV-01', domain: 'Cardiovascular', age: 58, gender: 'male',
    presentation: '58 y/o m with substernal chest pressure radiating to jaw, profuse sweating, nausea. BP 142/88, HR 98.',
    labs: [{ testName: 'Troponin I', value: '0.94 ng/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['acute coronary syndrome', 'nstemi', 'acs'],
  },
  {
    id: 'CV-02', domain: 'Cardiovascular', age: 71, gender: 'female',
    presentation: '71 y/o f with crushing chest pain, diaphoresis, dyspnea. Denies fever or cough.',
    labs: [{ testName: 'Troponin T', value: '240 ng/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['acute coronary syndrome', 'nstemi', 'acs'],
  },
  {
    id: 'CV-03', domain: 'Cardiovascular', age: 64, gender: 'male',
    presentation: '64 y/o m with retrosternal tightness and angina on exertion, now at rest with nausea and tachycardia HR 110.',
    labs: [{ testName: 'High-sensitivity Troponin', value: '180 ng/L', status: 'Abnormal', interpretation: 'Elevated' }],
    expectedTargets: ['acute coronary syndrome', 'nstemi'],
  },
  {
    id: 'CV-04', domain: 'Cardiovascular', age: 76, gender: 'male',
    presentation: '76 y/o m with orthopnea, paroxysmal nocturnal dyspnea, bilateral leg edema, bibasilar crackles, JVD. SpO2 89%.',
    labs: [{ testName: 'BNP', value: '2150 pg/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['heart failure', 'adhf'],
  },
  {
    id: 'CV-05', domain: 'Cardiovascular', age: 69, gender: 'female',
    presentation: '69 y/o f with worsening dyspnea, S3 gallop, pitting pedal edema, crackles at lung bases. BP 156/92, HR 104.',
    labs: [{ testName: 'NT-proBNP', value: '4800 pg/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['heart failure', 'adhf'],
  },
  {
    id: 'CV-06', domain: 'Cardiovascular', age: 82, gender: 'male',
    presentation: '82 y/o m with acute pulmonary edema, orthopnea, PND, bilateral ankle oedema, elevated JVD.',
    labs: [{ testName: 'BNP', value: '1620 pg/mL', status: 'Abnormal', interpretation: 'Elevated' }],
    expectedTargets: ['heart failure', 'adhf'],
  },
  {
    id: 'CV-07', domain: 'Cardiovascular', age: 63, gender: 'male',
    presentation: '63 y/o m sudden ripping chest pain radiating to interscapular back. BP right arm 194/106, left arm 142/78.',
    expectedTargets: ['aortic dissection'],
  },
  {
    id: 'CV-08', domain: 'Cardiovascular', age: 59, gender: 'female',
    presentation: '59 y/o f with tearing chest pain to back, diaphoresis, BP R arm 186/98 L arm 134/74, tachycardia.',
    expectedTargets: ['aortic dissection'],
  },
  {
    id: 'CV-09', domain: 'Cardiovascular', age: 72, gender: 'male',
    presentation: '72 y/o m with sudden tearing pain in chest and back, inter-arm BP differential, right arm 178/94 left arm 126/70.',
    expectedTargets: ['aortic dissection'],
  },
  {
    id: 'CV-10', domain: 'Cardiovascular', age: 39, gender: 'male',
    presentation: '39 y/o m with IV drug use, fever 39.4C, rigors, new holosystolic murmur, Janeway lesions, Osler nodes.',
    labs: [{ testName: 'Blood Culture', value: 'Staphylococcus aureus', status: 'Critical', interpretation: 'Positive' }],
    expectedTargets: ['endocarditis'],
  },
  {
    id: 'CV-11', domain: 'Cardiovascular', age: 52, gender: 'female',
    presentation: '52 y/o f with prosthetic valve, 2 weeks fever 38.9C, night sweats, new diastolic murmur, splinter hemorrhages.',
    labs: [{ testName: 'Blood Culture', value: 'Streptococcus viridans', status: 'Critical', interpretation: 'Positive' }],
    expectedTargets: ['endocarditis'],
  },
  {
    id: 'CV-12', domain: 'Cardiovascular', age: 47, gender: 'male',
    presentation: '47 y/o m with fever, new heart murmur, Roth spots, echocardiogram showing mitral vegetation.',
    labs: [{ testName: 'Blood Culture', value: 'Enterococcus faecalis', status: 'Critical', interpretation: 'Positive' }],
    expectedTargets: ['endocarditis'],
  },
  {
    id: 'CV-13', domain: 'Cardiovascular', age: 66, gender: 'male',
    presentation: '66 y/o m with substernal chest pain, hypotension BP 78/48, diaphoresis, tachycardia HR 122.',
    labs: [{ testName: 'Troponin I', value: '4.2 ng/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['acute coronary syndrome', 'nstemi', 'stemi'],
  },
  {
    id: 'CV-14', domain: 'Cardiovascular', age: 61, gender: 'female',
    presentation: '61 y/o f with crushing chest pressure, nausea, sweating, and dyspnea. Denies fever or leg swelling.',
    labs: [{ testName: 'Troponin I', value: '0.65 ng/mL', status: 'Abnormal', interpretation: 'Elevated' }],
    expectedTargets: ['acute coronary syndrome', 'nstemi'],
  },
  {
    id: 'CV-15', domain: 'Cardiovascular', age: 75, gender: 'male',
    presentation: '75 y/o m with dyspnea, orthopnea, bilateral crackles, peripheral oedema, HR 102, SpO2 88%.',
    labs: [{ testName: 'BNP', value: '1490 pg/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['heart failure', 'adhf'],
  },

  // ═══════════════════════════════════════════════════════════
  // 2. PULMONARY / RESPIRATORY (15 cases)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'PULM-101', domain: 'Pulmonary', age: 65, gender: 'male',
    presentation: '65 y/o m with fever 39.0C, productive cough with purulent sputum, focal right base crackles, tachypnea RR 26, SpO2 90%.',
    expectedTargets: ['pneumonia', 'cap'],
  },
  {
    id: 'PULM-102', domain: 'Pulmonary', age: 54, gender: 'female',
    presentation: '54 y/o f with rust-colored sputum, productive cough, rigors, fever 38.8C, bronchial breath sounds and consolidation.',
    expectedTargets: ['pneumonia', 'cap'],
  },
  {
    id: 'PULM-103', domain: 'Pulmonary', age: 78, gender: 'male',
    presentation: '78 y/o m with cough, yellow sputum, fever 38.6C, pleuritic pain, inspiratory crackles, SpO2 89%.',
    labs: [{ testName: 'WBC', value: '16.8 x10^9/L', status: 'Abnormal', interpretation: 'Leukocytosis' }],
    expectedTargets: ['pneumonia', 'cap'],
  },
  {
    id: 'PULM-104', domain: 'Pulmonary', age: 44, gender: 'female',
    presentation: '44 y/o f with acute dyspnea, pleuritic chest pain, hemoptysis, unilateral left calf swelling after 10-hour flight. HR 122, SpO2 89%.',
    expectedTargets: ['pulmonary embolism', 'pe'],
  },
  {
    id: 'PULM-105', domain: 'Pulmonary', age: 57, gender: 'male',
    presentation: '57 y/o m 5 days post knee replacement with sudden pleuritic chest pain, shortness of breath, tachycardia HR 118, calf tenderness.',
    labs: [{ testName: 'D-dimer', value: '3400 ng/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['pulmonary embolism', 'pe'],
  },
  {
    id: 'PULM-106', domain: 'Pulmonary', age: 36, gender: 'female',
    presentation: '36 y/o f on oral contraceptives with acute dyspnea, sharp pleuritic chest pain, unilateral leg swelling, SpO2 90%.',
    labs: [{ testName: 'D-dimer', value: '2100 ng/mL', status: 'Abnormal', interpretation: 'Elevated' }],
    expectedTargets: ['pulmonary embolism', 'pe'],
  },
  {
    id: 'PULM-107', domain: 'Pulmonary', age: 25, gender: 'male',
    presentation: '25 y/o m known asthmatic with severe wheezing, prolonged expiration, accessory muscle use, tachypnea RR 30, SpO2 89%.',
    expectedTargets: ['asthma', 'bronchospasm'],
  },
  {
    id: 'PULM-108', domain: 'Pulmonary', age: 32, gender: 'female',
    presentation: '32 y/o f with acute bronchospasm, expiratory wheeze, dyspnea, peak flow reduced. Denies fever or leg swelling.',
    expectedTargets: ['asthma', 'bronchospasm'],
  },
  {
    id: 'PULM-109', domain: 'Pulmonary', age: 19, gender: 'male',
    presentation: '19 y/o m with asthma flare, diffuse polyphonic wheezing, shortness of breath, RR 28, HR 116.',
    expectedTargets: ['asthma', 'bronchospasm'],
  },
  {
    id: 'PULM-110', domain: 'Pulmonary', age: 27, gender: 'male',
    presentation: '27 y/o m sudden pleuritic chest pain, absent breath sounds left hemithorax, tracheal deviation to right, hypotension BP 78/48, SpO2 83%.',
    expectedTargets: ['pneumothorax'],
  },
  {
    id: 'PULM-111', domain: 'Pulmonary', age: 34, gender: 'female',
    presentation: '34 y/o f post central line placement with acute dyspnea, absent breath sounds right side, hyperresonance, JVD, BP 84/52.',
    expectedTargets: ['pneumothorax'],
  },
  {
    id: 'PULM-112', domain: 'Pulmonary', age: 22, gender: 'male',
    presentation: '22 y/o m tall thin build with sudden sharp chest pain, absent breath sounds on right, reduced chest expansion, SpO2 88%.',
    expectedTargets: ['pneumothorax'],
  },
  {
    id: 'PULM-113', domain: 'Pulmonary', age: 70, gender: 'female',
    presentation: '70 y/o f with productive cough, fever 39.2C, crackles at left lower zone, RR 24, leukocytosis.',
    labs: [{ testName: 'WBC', value: '18.2 x10^9/L', status: 'Abnormal', interpretation: 'Elevated' }],
    expectedTargets: ['pneumonia', 'cap'],
  },
  {
    id: 'PULM-114', domain: 'Pulmonary', age: 62, gender: 'male',
    presentation: '62 y/o m immobilized after hip fracture with acute dyspnea, tachycardia HR 114, hypoxemia SpO2 88%, haemoptysis.',
    labs: [{ testName: 'D-dimer', value: '4100 ng/mL', status: 'Critical', interpretation: 'Positive' }],
    expectedTargets: ['pulmonary embolism', 'pe'],
  },
  {
    id: 'PULM-115', domain: 'Pulmonary', age: 41, gender: 'female',
    presentation: '41 y/o f with wheezing, severe shortness of breath, accessory muscle use, SpO2 90%, denies fever or chest pain.',
    expectedTargets: ['asthma', 'bronchospasm'],
  },

  // ═══════════════════════════════════════════════════════════
  // 3. GASTROINTESTINAL / ABDOMINAL (15 cases)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'GI-101', domain: 'GI / Surgery', age: 21, gender: 'male',
    presentation: '21 y/o m with periumbilical pain migrating to RLQ, McBurney point tenderness, rebound tenderness, guarding, fever 38.3C.',
    labs: [{ testName: 'WBC', value: '15.4 x10^9/L', status: 'Abnormal', interpretation: 'Leukocytosis' }],
    expectedTargets: ['appendicitis'],
  },
  {
    id: 'GI-102', domain: 'GI / Surgery', age: 29, gender: 'female',
    presentation: '29 y/o f with right lower quadrant pain, nausea, anorexia, Rovsing sign positive, guarding, low-grade fever 38.1C.',
    expectedTargets: ['appendicitis'],
  },
  {
    id: 'GI-103', domain: 'GI / Surgery', age: 16, gender: 'male',
    presentation: '16 y/o m with RLQ pain, McBurney tenderness, vomiting, rebound, WBC elevated.',
    labs: [{ testName: 'WBC', value: '17.1 x10^9/L', status: 'Abnormal', interpretation: 'Elevated' }],
    expectedTargets: ['appendicitis'],
  },
  {
    id: 'GI-104', domain: 'GI / Surgery', age: 48, gender: 'female',
    presentation: '48 y/o f with postprandial RUQ pain, positive Murphy sign, fever 38.5C, nausea and vomiting.',
    labs: [{ testName: 'WBC', value: '14.6 x10^9/L', status: 'Abnormal', interpretation: 'Leukocytosis' }],
    expectedTargets: ['cholecystitis'],
  },
  {
    id: 'GI-105', domain: 'GI / Surgery', age: 55, gender: 'male',
    presentation: '55 y/o m with right upper quadrant pain, Murphy sign positive, fever 38.7C, mild jaundice.',
    expectedTargets: ['cholecystitis'],
  },
  {
    id: 'GI-106', domain: 'GI / Surgery', age: 42, gender: 'female',
    presentation: '42 y/o f with severe RUQ pain, inspiratory arrest on palpation (Murphy sign), nausea, fever 38.4C.',
    expectedTargets: ['cholecystitis'],
  },
  {
    id: 'GI-107', domain: 'GI / Surgery', age: 49, gender: 'male',
    presentation: '49 y/o m with heavy alcohol use, severe epigastric pain radiating to back, persistent vomiting, tachycardia HR 112.',
    labs: [{ testName: 'Serum Lipase', value: '1420 U/L', status: 'Critical', interpretation: 'Markedly elevated' }],
    expectedTargets: ['pancreatitis'],
  },
  {
    id: 'GI-108', domain: 'GI / Surgery', age: 61, gender: 'female',
    presentation: '61 y/o f with acute epigastric pain, nausea, vomiting, fever 38.2C.',
    labs: [{ testName: 'Lipase', value: '980 U/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['pancreatitis'],
  },
  {
    id: 'GI-109', domain: 'GI / Surgery', age: 38, gender: 'male',
    presentation: '38 y/o m with binge alcohol intake, boring epigastric pain, vomiting, tachycardia.',
    labs: [{ testName: 'Lipase', value: '760 U/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['pancreatitis'],
  },
  {
    id: 'GI-110', domain: 'GI / Surgery', age: 74, gender: 'male',
    presentation: '74 y/o m with severe abdominal pain out of proportion to benign physical exam, rectal bleeding, tachycardia HR 118.',
    labs: [{ testName: 'Serum Lactate', value: '6.2 mmol/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['mesenteric ischemia'],
  },
  {
    id: 'GI-111', domain: 'GI / Surgery', age: 68, gender: 'female',
    presentation: '68 y/o f with pain out of proportion to exam, diffuse abdominal pain, nausea, vomiting, elevated lactate.',
    labs: [{ testName: 'Lactate', value: '5.1 mmol/L', status: 'Critical', interpretation: 'High' }],
    expectedTargets: ['mesenteric ischemia'],
  },
  {
    id: 'GI-112', domain: 'GI / Surgery', age: 79, gender: 'male',
    presentation: '79 y/o m with acute abdominal pain out of proportion, tachycardia, metabolic acidosis.',
    labs: [{ testName: 'Lactate', value: '4.8 mmol/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['mesenteric ischemia'],
  },
  {
    id: 'GI-113', domain: 'GI / Surgery', age: 58, gender: 'male',
    presentation: '58 y/o m with coffee-ground hematemesis, melena, hypotension BP 86/54, tachycardia HR 124.',
    labs: [{ testName: 'Hemoglobin', value: '6.8 g/dL', status: 'Critical', interpretation: 'Severe anaemia' }],
    expectedTargets: ['gastrointestinal hemorrhage', 'upper gi'],
  },
  {
    id: 'GI-114', domain: 'GI / Surgery', age: 64, gender: 'female',
    presentation: '64 y/o f on NSAIDs with bright red haematemesis, black tarry melena stools, HR 116, BP 92/58.',
    labs: [{ testName: 'Hemoglobin', value: '7.4 g/dL', status: 'Critical', interpretation: 'Low' }],
    expectedTargets: ['gastrointestinal hemorrhage', 'upper gi'],
  },
  {
    id: 'GI-115', domain: 'GI / Surgery', age: 51, gender: 'male',
    presentation: '51 y/o m with cirrhosis presenting with large-volume hematemesis and syncope, BP 82/50, HR 128.',
    labs: [{ testName: 'Hemoglobin', value: '7.1 g/dL', status: 'Critical', interpretation: 'Anaemia' }],
    expectedTargets: ['gastrointestinal hemorrhage', 'upper gi'],
  },

  // ═══════════════════════════════════════════════════════════
  // 4. NEUROLOGICAL (15 cases)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'NEURO-101', domain: 'Neurology', age: 70, gender: 'male',
    presentation: '70 y/o m sudden onset right-sided hemiparesis, left facial droop, expressive aphasia, slurred speech (dysarthria).',
    expectedTargets: ['ischemic stroke', 'cva'],
  },
  {
    id: 'NEURO-102', domain: 'Neurology', age: 66, gender: 'female',
    presentation: '66 y/o f acute left arm and leg weakness (hemiparesis), facial droop, dysarthria, onset 45 mins ago.',
    expectedTargets: ['ischemic stroke', 'cva'],
  },
  {
    id: 'NEURO-103', domain: 'Neurology', age: 74, gender: 'male',
    presentation: '74 y/o m with sudden aphasia, right hemiparesis, confusion. Denies headache or fever.',
    expectedTargets: ['ischemic stroke', 'cva'],
  },
  {
    id: 'NEURO-104', domain: 'Neurology', age: 58, gender: 'female',
    presentation: '58 y/o f with sudden facial droop and slurred speech (dysarthria), mild left-sided weakness.',
    expectedTargets: ['ischemic stroke', 'cva'],
  },
  {
    id: 'NEURO-105', domain: 'Neurology', age: 47, gender: 'female',
    presentation: '47 y/o f with sudden worst headache of life (thunderclap headache), nuchal rigidity, photophobia, vomiting.',
    expectedTargets: ['subarachnoid', 'sah'],
  },
  {
    id: 'NEURO-106', domain: 'Neurology', age: 53, gender: 'male',
    presentation: '53 y/o m with instantaneous thunderclap headache during exertion, neck stiffness, photophobia, altered consciousness.',
    expectedTargets: ['subarachnoid', 'sah'],
  },
  {
    id: 'NEURO-107', domain: 'Neurology', age: 42, gender: 'female',
    presentation: '42 y/o f with sudden explosive thunderclap headache, vomiting, and drowsiness. Denies fever.',
    expectedTargets: ['subarachnoid', 'sah'],
  },
  {
    id: 'NEURO-108', domain: 'Neurology', age: 39, gender: 'male',
    presentation: '39 y/o m with worst headache of life reaching peak in seconds, photophobia, neck stiffness.',
    expectedTargets: ['subarachnoid', 'sah'],
  },
  {
    id: 'NEURO-109', domain: 'Neurology', age: 23, gender: 'male',
    presentation: '23 y/o m college student with fever 39.6C, severe headache, nuchal rigidity, photophobia, petechial rash, confusion.',
    expectedTargets: ['meningitis'],
  },
  {
    id: 'NEURO-110', domain: 'Neurology', age: 31, gender: 'female',
    presentation: '31 y/o f with fever 39.3C, headache, positive Kernig and Brudzinski signs, altered mental status.',
    expectedTargets: ['meningitis'],
  },
  {
    id: 'NEURO-111', domain: 'Neurology', age: 18, gender: 'male',
    presentation: '18 y/o m with high fever 39.8C, neck stiffness, non-blanching petechiae, lethargy, photophobia.',
    expectedTargets: ['meningitis'],
  },
  {
    id: 'NEURO-112', domain: 'Neurology', age: 29, gender: 'male',
    presentation: '29 y/o m with witnessed generalized tonic-clonic seizure lasting 4 minutes, post-ictal confusion, tongue biting.',
    expectedTargets: ['seizure', 'status epilepticus'],
  },
  {
    id: 'NEURO-113', domain: 'Neurology', age: 44, gender: 'female',
    presentation: '44 y/o f with recurrent convulsions (seizure), post-ictal drowsiness, urinary incontinence, HR 112.',
    expectedTargets: ['seizure', 'status epilepticus'],
  },
  {
    id: 'NEURO-114', domain: 'Neurology', age: 35, gender: 'male',
    presentation: '35 y/o m brought in post-ictal state after witnessed tonic-clonic seizure at work.',
    expectedTargets: ['seizure', 'status epilepticus'],
  },
  {
    id: 'NEURO-115', domain: 'Neurology', age: 62, gender: 'female',
    presentation: '62 y/o f with fever 39.1C, nuchal rigidity, severe headache, vomiting, Kernig sign positive.',
    expectedTargets: ['meningitis'],
  },

  // ═══════════════════════════════════════════════════════════
  // 5. INFECTIOUS DISEASE & SEPSIS (15 cases)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'ID-101', domain: 'ID & Sepsis', age: 34, gender: 'male',
    presentation: '34 y/o m returned from Ghana 8 days ago with cyclical fever 39.7C, shaking rigors, splenomegaly.',
    labs: [{ testName: 'Malaria RDT', value: 'Positive for P. falciparum', status: 'Critical', interpretation: 'Positive' }],
    expectedTargets: ['malaria'],
  },
  {
    id: 'ID-102', domain: 'ID & Sepsis', age: 28, gender: 'female',
    presentation: '28 y/o f after travel to Nigeria presents with high fever 39.5C, chills, rigors, thrombocytopenia.',
    labs: [{ testName: 'Platelets', value: '68 x10^9/L', status: 'Abnormal', interpretation: 'Thrombocytopenia' }],
    expectedTargets: ['malaria'],
  },
  {
    id: 'ID-103', domain: 'ID & Sepsis', age: 41, gender: 'male',
    presentation: '41 y/o m from Kenya with fever 39.4C, rigors, splenomegaly, anaemia, altered consciousness.',
    labs: [{ testName: 'Giemsa Blood Film', value: 'Positive trophozoites', status: 'Critical', interpretation: 'Positive' }],
    expectedTargets: ['malaria'],
  },
  {
    id: 'ID-104', domain: 'ID & Sepsis', age: 73, gender: 'female',
    presentation: '73 y/o f with fever 39.2C, tachycardia HR 124, tachypnea RR 28, hypotension BP 78/46, confusion.',
    labs: [{ testName: 'Serum Lactate', value: '4.6 mmol/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['sepsis', 'septic shock'],
  },
  {
    id: 'ID-105', domain: 'ID & Sepsis', age: 67, gender: 'male',
    presentation: '67 y/o m with fever 39.0C, hypotension BP 82/50, HR 118, RR 26, altered mental status, leukocytosis.',
    labs: [
      { testName: 'Lactate', value: '3.9 mmol/L', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'WBC', value: '21.0 x10^9/L', status: 'Abnormal', interpretation: 'Leukocytosis' },
    ],
    expectedTargets: ['sepsis', 'septic shock'],
  },
  {
    id: 'ID-106', domain: 'ID & Sepsis', age: 80, gender: 'female',
    presentation: '80 y/o f with hypothermia/fever 38.9C, HR 122, RR 26, confusion, BP 84/52.',
    labs: [{ testName: 'Lactate', value: '5.3 mmol/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['sepsis', 'septic shock'],
  },
  {
    id: 'ID-107', domain: 'ID & Sepsis', age: 33, gender: 'female',
    presentation: '33 y/o f with fever 39.1C, right flank pain, CVA tenderness, dysuria, urinary frequency, nausea.',
    labs: [{ testName: 'Urinalysis', value: 'Positive leukocyte esterase and nitrites', status: 'Abnormal', interpretation: 'Pyuria / Positive' }],
    expectedTargets: ['pyelonephritis', 'urosepsis'],
  },
  {
    id: 'ID-108', domain: 'ID & Sepsis', age: 69, gender: 'male',
    presentation: '69 y/o m with fever 38.9C, left CVA tenderness, dysuria, tachycardia HR 112, rigors.',
    labs: [{ testName: 'Urinalysis', value: 'Numerous WBC, nitrites positive', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['pyelonephritis', 'urosepsis'],
  },
  {
    id: 'ID-109', domain: 'ID & Sepsis', age: 45, gender: 'female',
    presentation: '45 y/o f with flank pain, fever 38.8C, CVA tenderness, leukocytosis.',
    labs: [{ testName: 'WBC', value: '16.5 x10^9/L', status: 'Abnormal', interpretation: 'Leukocytosis' }],
    expectedTargets: ['pyelonephritis', 'urosepsis'],
  },
  {
    id: 'ID-110', domain: 'ID & Sepsis', age: 56, gender: 'male',
    presentation: '56 y/o m with fever 39.0C, dysuria, flank pain, positive urinalysis, elevated lactate.',
    labs: [
      { testName: 'Urinalysis', value: 'Pyuria, nitrites positive', status: 'Abnormal', interpretation: 'Positive' },
      { testName: 'Lactate', value: '3.2 mmol/L', status: 'Abnormal', interpretation: 'Elevated' },
    ],
    expectedTargets: ['pyelonephritis', 'urosepsis', 'sepsis'],
  },
  {
    id: 'ID-111', domain: 'ID & Sepsis', age: 26, gender: 'male',
    presentation: '26 y/o m recently returned from sub-Saharan Africa with fever 39.6C, rigors, splenomegaly.',
    expectedTargets: ['malaria'],
  },
  {
    id: 'ID-112', domain: 'ID & Sepsis', age: 61, gender: 'female',
    presentation: '61 y/o f with fever 38.9C, HR 120, RR 28, BP 80/48, altered consciousness.',
    labs: [{ testName: 'Lactate', value: '4.2 mmol/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['sepsis', 'septic shock'],
  },
  {
    id: 'ID-113', domain: 'ID & Sepsis', age: 38, gender: 'male',
    presentation: '38 y/o m with fever 39.2C, new heart murmur, IV drug use, splinter hemorrhages, blood cultures positive for S. aureus.',
    labs: [{ testName: 'Blood Culture', value: 'Staphylococcus aureus', status: 'Critical', interpretation: 'Positive' }],
    expectedTargets: ['endocarditis'],
  },
  {
    id: 'ID-114', domain: 'ID & Sepsis', age: 52, gender: 'female',
    presentation: '52 y/o f with fever 39.4C, nuchal rigidity, headache, photophobia, petechiae.',
    expectedTargets: ['meningitis'],
  },
  {
    id: 'ID-115', domain: 'ID & Sepsis', age: 71, gender: 'male',
    presentation: '71 y/o m with fever 38.7C, flank pain, CVA tenderness, dysuria, positive urine culture.',
    labs: [{ testName: 'Urinalysis', value: 'Pyuria positive', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['pyelonephritis', 'urosepsis'],
  },

  // ═══════════════════════════════════════════════════════════
  // 6. RENAL & ENDOCRINE / METABOLIC (15 cases)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'MET-101', domain: 'Renal & Metabolic', age: 22, gender: 'female',
    presentation: '22 y/o f with polyuria, polydipsia, Kussmaul breathing, fruity breath odor, vomiting, tachycardia HR 118.',
    labs: [
      { testName: 'Blood Glucose', value: '520 mg/dL', status: 'Critical', interpretation: 'Hyperglycemia' },
      { testName: 'Serum Ketones', value: 'Strongly Positive', status: 'Critical', interpretation: 'Positive' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },
  {
    id: 'MET-102', domain: 'Renal & Metabolic', age: 19, gender: 'male',
    presentation: '19 y/o m Type 1 DM missed insulin with abdominal pain, nausea, Kussmaul respirations, polyuria.',
    labs: [
      { testName: 'Glucose', value: '485 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Urine Ketones', value: '3+ Positive', status: 'Critical', interpretation: 'Positive' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },
  {
    id: 'MET-103', domain: 'Renal & Metabolic', age: 31, gender: 'female',
    presentation: '31 y/o f with polydipsia, polyuria, fruity breath, deep rapid breathing (Kussmaul), vomiting.',
    labs: [
      { testName: 'Glucose', value: '440 mg/dL', status: 'Critical', interpretation: 'Hyperglycaemia' },
      { testName: 'Beta-hydroxybutyrate', value: '5.6 mmol/L', status: 'Critical', interpretation: 'Elevated ketones' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },
  {
    id: 'MET-104', domain: 'Renal & Metabolic', age: 27, gender: 'male',
    presentation: '27 y/o m with Kussmaul respirations, vomiting, tachycardia HR 114.',
    labs: [
      { testName: 'Blood Glucose', value: '560 mg/dL', status: 'Critical', interpretation: 'High' },
      { testName: 'Serum Ketones', value: 'Positive', status: 'Critical', interpretation: 'Ketosis' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },
  {
    id: 'MET-105', domain: 'Renal & Metabolic', age: 35, gender: 'female',
    presentation: '35 y/o f with polyuria, polydipsia, fruity breath, nausea.',
    labs: [
      { testName: 'Glucose', value: '390 mg/dL', status: 'Critical', interpretation: 'Hyperglycemia' },
      { testName: 'Ketones', value: 'Positive', status: 'Critical', interpretation: 'Positive' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },
  {
    id: 'MET-106', domain: 'Renal & Metabolic', age: 68, gender: 'male',
    presentation: '68 y/o m with oliguria (urine output 150 mL/24h), peripheral oedema, nausea, confusion.',
    labs: [
      { testName: 'Serum Creatinine', value: '4.8 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Serum Potassium', value: '6.4 mmol/L', status: 'Critical', interpretation: 'Hyperkalemia' },
    ],
    expectedTargets: ['acute kidney injury', 'aki'],
  },
  {
    id: 'MET-107', domain: 'Renal & Metabolic', age: 74, gender: 'female',
    presentation: '74 y/o f with decreased urine output (oliguria), lethargy, nausea after NSAIDs and dehydration.',
    labs: [
      { testName: 'Creatinine', value: '3.9 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Potassium', value: '5.9 mmol/L', status: 'Abnormal', interpretation: 'Elevated' },
    ],
    expectedTargets: ['acute kidney injury', 'aki'],
  },
  {
    id: 'MET-108', domain: 'Renal & Metabolic', age: 61, gender: 'male',
    presentation: '61 y/o m post contrast CT with oliguria, oedema, rising creatinine.',
    labs: [{ testName: 'Creatinine', value: '3.4 mg/dL', status: 'Critical', interpretation: 'High' }],
    expectedTargets: ['acute kidney injury', 'aki'],
  },
  {
    id: 'MET-109', domain: 'Renal & Metabolic', age: 77, gender: 'female',
    presentation: '77 y/o f with anuria/oliguria, altered consciousness, fluid overload.',
    labs: [
      { testName: 'Creatinine', value: '5.2 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Potassium', value: '6.6 mmol/L', status: 'Critical', interpretation: 'Hyperkalaemia' },
    ],
    expectedTargets: ['acute kidney injury', 'aki'],
  },
  {
    id: 'MET-110', domain: 'Renal & Metabolic', age: 59, gender: 'male',
    presentation: '59 y/o m with rhabdomyolysis, oliguria, dark urine, nausea.',
    labs: [
      { testName: 'Creatinine', value: '4.1 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Potassium', value: '6.1 mmol/L', status: 'Critical', interpretation: 'Elevated' },
    ],
    expectedTargets: ['acute kidney injury', 'aki'],
  },
  {
    id: 'MET-111', domain: 'Renal & Metabolic', age: 24, gender: 'male',
    presentation: '24 y/o m with polyuria, polydipsia, Kussmaul breathing.',
    labs: [
      { testName: 'Glucose', value: '510 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Ketones', value: 'Positive', status: 'Critical', interpretation: 'Positive' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },
  {
    id: 'MET-112', domain: 'Renal & Metabolic', age: 72, gender: 'male',
    presentation: '72 y/o m with urinary retention, oliguria, nausea.',
    labs: [{ testName: 'Serum Creatinine', value: '4.5 mg/dL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['acute kidney injury', 'aki'],
  },
  {
    id: 'MET-113', domain: 'Renal & Metabolic', age: 29, gender: 'female',
    presentation: '29 y/o f with abdominal pain, vomiting, fruity breath, polyuria.',
    labs: [
      { testName: 'Glucose', value: '470 mg/dL', status: 'Critical', interpretation: 'Hyperglycemia' },
      { testName: 'Serum Ketones', value: 'Positive', status: 'Critical', interpretation: 'Positive' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },
  {
    id: 'MET-114', domain: 'Renal & Metabolic', age: 66, gender: 'female',
    presentation: '66 y/o f with septic hypotension and oliguria.',
    labs: [
      { testName: 'Creatinine', value: '3.6 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Potassium', value: '5.8 mmol/L', status: 'Abnormal', interpretation: 'Elevated' },
    ],
    expectedTargets: ['acute kidney injury', 'aki'],
  },
  {
    id: 'MET-115', domain: 'Renal & Metabolic', age: 20, gender: 'male',
    presentation: '20 y/o m with polydipsia, polyuria, Kussmaul breathing, tachycardia.',
    labs: [
      { testName: 'Glucose', value: '590 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Ketones', value: 'Positive', status: 'Critical', interpretation: 'Positive' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },

  // ═══════════════════════════════════════════════════════════
  // 7. OB/GYN, ALLERGY & RESUSCITATION (15 cases)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'OAR-101', domain: 'OB/Allergy/Resus', age: 26, gender: 'female',
    presentation: '26 y/o f with 7 weeks amenorrhea, acute left pelvic pain, vaginal spotting, cervical motion tenderness, BP 92/58, HR 118.',
    labs: [{ testName: 'Quantitative beta-hCG', value: '3400 mIU/mL', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['ectopic pregnancy'],
  },
  {
    id: 'OAR-102', domain: 'OB/Allergy/Resus', age: 31, gender: 'female',
    presentation: '31 y/o f with missed period (amenorrhea), pelvic pain, vaginal bleeding, hypotension BP 84/50, HR 126.',
    labs: [{ testName: 'Urine beta-hCG', value: 'Positive', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['ectopic pregnancy'],
  },
  {
    id: 'OAR-103', domain: 'OB/Allergy/Resus', age: 24, gender: 'female',
    presentation: '24 y/o f with severe pelvic pain, cervical motion tenderness, vaginal bleeding, tachycardia HR 114.',
    labs: [{ testName: 'Serum beta-hCG', value: '2100 mIU/mL', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['ectopic pregnancy'],
  },
  {
    id: 'OAR-104', domain: 'OB/Allergy/Resus', age: 29, gender: 'female',
    presentation: '29 y/o f with amenorrhea 6 weeks, unilateral pelvic pain, positive pregnancy test.',
    labs: [{ testName: 'Beta-hCG', value: '1850 mIU/mL', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['ectopic pregnancy'],
  },
  {
    id: 'OAR-105', domain: 'OB/Allergy/Resus', age: 34, gender: 'female',
    presentation: '34 y/o f with cervical motion tenderness, pelvic pain, vaginal spotting, BP 88/54.',
    expectedTargets: ['ectopic pregnancy'],
  },
  {
    id: 'OAR-106', domain: 'OB/Allergy/Resus', age: 22, gender: 'male',
    presentation: '22 y/o m 10 mins after peanut ingestion with generalized urticaria, lip angioedema, stridor, wheeze, dyspnea, BP 78/46, HR 132.',
    expectedTargets: ['anaphylaxis'],
  },
  {
    id: 'OAR-107', domain: 'OB/Allergy/Resus', age: 37, gender: 'female',
    presentation: '37 y/o f after IV amoxicillin with diffuse hives (urticaria), tongue swelling (angioedema), acute dyspnea, hypotension BP 80/48.',
    expectedTargets: ['anaphylaxis'],
  },
  {
    id: 'OAR-108', domain: 'OB/Allergy/Resus', age: 18, gender: 'male',
    presentation: '18 y/o m after bee sting with urticaria, inspiratory stridor, bronchospasm wheeze, dyspnea, SpO2 88%.',
    expectedTargets: ['anaphylaxis'],
  },
  {
    id: 'OAR-109', domain: 'OB/Allergy/Resus', age: 45, gender: 'female',
    presentation: '45 y/o f with facial angioedema, urticaria, shortness of breath, tachycardia HR 124, BP 84/52.',
    expectedTargets: ['anaphylaxis'],
  },
  {
    id: 'OAR-110', domain: 'OB/Allergy/Resus', age: 30, gender: 'male',
    presentation: '30 y/o m with acute urticaria, stridor, wheezing, and severe hypotension BP 76/44.',
    expectedTargets: ['anaphylaxis'],
  },
  {
    id: 'OAR-111', domain: 'OB/Allergy/Resus', age: 62, gender: 'male',
    presentation: '62 y/o m unresponsive, pulseless, agonal respirations, ventricular fibrillation on monitor, cardiac arrest.',
    expectedTargets: ['ventricular fibrillation', 'cardiac arrest'],
  },
  {
    id: 'OAR-112', domain: 'OB/Allergy/Resus', age: 55, gender: 'female',
    presentation: '55 y/o f witnessed cardiac arrest in ED, pulseless, CPR in progress, ventricular fibrillation.',
    expectedTargets: ['ventricular fibrillation', 'cardiac arrest'],
  },
  {
    id: 'OAR-113', domain: 'OB/Allergy/Resus', age: 71, gender: 'male',
    presentation: '71 y/o m found unresponsive with no pulse, asystole/cardiac arrest, BP 58/30, SpO2 72%.',
    expectedTargets: ['ventricular fibrillation', 'cardiac arrest'],
  },
  {
    id: 'OAR-114', domain: 'OB/Allergy/Resus', age: 48, gender: 'male',
    presentation: '48 y/o m collapsed, pulseless electrical activity (PEA) cardiac arrest, agonal breathing.',
    expectedTargets: ['ventricular fibrillation', 'cardiac arrest'],
  },
  {
    id: 'OAR-115', domain: 'OB/Allergy/Resus', age: 27, gender: 'female',
    presentation: '27 y/o f with 8 weeks amenorrhea, severe pelvic pain, vaginal bleeding, HR 122, BP 86/52.',
    labs: [{ testName: 'Beta-hCG', value: '4200 mIU/mL', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['ectopic pregnancy'],
  },

  // ═══════════════════════════════════════════════════════════
  // 8. NEGATION & OVERLAPPING-FEATURE TRAPS (15 cases)
  // ═══════════════════════════════════════════════════════════
  {
    id: 'TRAP-01', domain: 'Negation & Traps', age: 60, gender: 'male',
    presentation: '60 y/o m with RLQ pain, McBurney tenderness, guarding, fever 38.4C. Denies chest pain, cough, or dysuria.',
    labs: [{ testName: 'Troponin I', value: '0.01 ng/mL', status: 'Normal', interpretation: 'Normal' }],
    expectedTargets: ['appendicitis'],
    forbidden: ['acute coronary syndrome', 'pneumonia', 'pyelonephritis'],
  },
  {
    id: 'TRAP-02', domain: 'Negation & Traps', age: 52, gender: 'female',
    presentation: '52 y/o f with fever 39.0C, productive cough, crackles at right base. Denies sub-Saharan travel, denies nuchal rigidity, denies leg swelling.',
    expectedTargets: ['pneumonia', 'cap'],
    forbidden: ['malaria', 'meningitis'],
  },
  {
    id: 'TRAP-03', domain: 'Negation & Traps', age: 36, gender: 'male',
    presentation: '36 y/o m returned from Africa with fever 39.2C and rigors, but malaria RDT is negative; has productive cough and focal crackles.',
    labs: [{ testName: 'Malaria RDT', value: 'Negative', status: 'Normal', interpretation: 'Negative' }],
    expectedTargets: ['pneumonia', 'cap'],
    forbidden: ['malaria'],
  },
  {
    id: 'TRAP-04', domain: 'Negation & Traps', age: 44, gender: 'female',
    presentation: '44 y/o f with RUQ pain, positive Murphy sign, fever 38.5C. Denies RLQ pain, denies chest pain, denies dysuria.',
    expectedTargets: ['cholecystitis'],
    forbidden: ['appendicitis', 'acute coronary syndrome', 'pyelonephritis'],
  },
  {
    id: 'TRAP-05', domain: 'Negation & Traps', age: 58, gender: 'male',
    presentation: '58 y/o m with sudden tearing chest pain to back, BP right arm 188/102 left arm 136/74. Troponin normal.',
    labs: [{ testName: 'Troponin I', value: '0.01 ng/mL', status: 'Normal', interpretation: 'Normal' }],
    expectedTargets: ['aortic dissection'],
  },
  {
    id: 'TRAP-06', domain: 'Negation & Traps', age: 31, gender: 'female',
    presentation: '31 y/o f with thunderclap headache, photophobia, nuchal rigidity. Denies fever, denies cough, denies abdominal pain.',
    expectedTargets: ['subarachnoid', 'sah'],
    forbidden: ['appendicitis', 'pneumonia'],
  },
  {
    id: 'TRAP-07', domain: 'Negation & Traps', age: 64, gender: 'male',
    presentation: '64 y/o m with acute pleuritic chest pain, dyspnea, unilateral calf swelling, SpO2 89%. Denies fever or productive cough.',
    expectedTargets: ['pulmonary embolism', 'pe'],
    forbidden: ['pneumonia'],
  },
  {
    id: 'TRAP-08', domain: 'Negation & Traps', age: 29, gender: 'female',
    presentation: '29 y/o f with fever 39.0C, CVA tenderness, flank pain, dysuria. Denies RLQ pain, denies cough, denies headache.',
    labs: [{ testName: 'Urinalysis', value: 'Positive pyuria and nitrites', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['pyelonephritis', 'urosepsis'],
    forbidden: ['appendicitis', 'pneumonia', 'meningitis'],
  },
  {
    id: 'TRAP-09', domain: 'Negation & Traps', age: 50, gender: 'male',
    presentation: '50 y/o m with epigastric pain, vomiting, alcohol use. Denies chest pain, denies RLQ pain, denies Murphy sign.',
    labs: [{ testName: 'Lipase', value: '1100 U/L', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['pancreatitis'],
    forbidden: ['appendicitis', 'cholecystitis', 'acute coronary syndrome'],
  },
  {
    id: 'TRAP-10', domain: 'Negation & Traps', age: 25, gender: 'female',
    presentation: '25 y/o f with 7 weeks amenorrhea, pelvic pain, vaginal bleeding, cervical motion tenderness. Denies fever, denies dysuria.',
    labs: [{ testName: 'Beta-hCG', value: '2900 mIU/mL', status: 'Abnormal', interpretation: 'Positive' }],
    expectedTargets: ['ectopic pregnancy'],
    forbidden: ['pyelonephritis', 'pneumonia'],
  },
  {
    id: 'TRAP-11', domain: 'Negation & Traps', age: 72, gender: 'male',
    presentation: '72 y/o m with sudden right hemiparesis, facial droop, aphasia. Denies headache, denies fever, denies seizure.',
    expectedTargets: ['ischemic stroke', 'cva'],
    forbidden: ['meningitis', 'seizure'],
  },
  {
    id: 'TRAP-12', domain: 'Negation & Traps', age: 21, gender: 'male',
    presentation: '21 y/o m with fever 39.5C, nuchal rigidity, headache, petechiae, photophobia. Denies cough, denies abdominal pain.',
    expectedTargets: ['meningitis'],
    forbidden: ['pneumonia', 'appendicitis'],
  },
  {
    id: 'TRAP-13', domain: 'Negation & Traps', age: 33, gender: 'female',
    presentation: '33 y/o f with urticaria, angioedema, stridor, dyspnea, BP 82/50. Denies fever, denies chest pain.',
    expectedTargets: ['anaphylaxis'],
    forbidden: ['acute coronary syndrome', 'pneumonia'],
  },
  {
    id: 'TRAP-14', domain: 'Negation & Traps', age: 23, gender: 'male',
    presentation: '23 y/o m with polyuria, polydipsia, Kussmaul breathing, fruity breath. Denies fever or cough.',
    labs: [
      { testName: 'Glucose', value: '505 mg/dL', status: 'Critical', interpretation: 'Elevated' },
      { testName: 'Ketones', value: 'Positive', status: 'Critical', interpretation: 'Positive' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
    forbidden: ['pneumonia', 'sepsis'],
  },
  {
    id: 'TRAP-15', domain: 'Negation & Traps', age: 65, gender: 'male',
    presentation: '65 y/o m with crushing substernal chest pain, diaphoresis, nausea. Denies tearing back pain, denies leg swelling, denies fever.',
    labs: [{ testName: 'Troponin I', value: '2.1 ng/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['acute coronary syndrome', 'nstemi'],
    forbidden: ['aortic dissection', 'pulmonary embolism', 'pneumonia'],
  },
];

async function runSuite() {
  const args = process.argv.slice(2);
  const domainArg = args.find((a) => a.startsWith('--domain='))?.split('=')[1]?.toLowerCase();
  const verbose = args.includes('--verbose') || Boolean(domainArg);

  const selectedCohort = domainArg
    ? COHORT.filter((tc) => tc.domain.toLowerCase().includes(domainArg))
    : COHORT;

  if (selectedCohort.length === 0) {
    console.error(`No cases matched --domain=${domainArg}`);
    process.exit(1);
  }

  const provider = new AutonomousClinicalProvider();
  const domainStats: Record<string, { total: number; top1: number; inDiff: number; unified: number; clean: number; misses: string[]; caseLogs: string[] }> = {};

  let totalTop1 = 0;
  let totalInDiff = 0;
  let totalUnified = 0;
  let totalClean = 0;
  let totalLatency = 0;

  for (const tc of selectedCohort) {
    if (!domainStats[tc.domain]) {
      domainStats[tc.domain] = { total: 0, top1: 0, inDiff: 0, unified: 0, clean: 0, misses: [], caseLogs: [] };
    }
    const ds = domainStats[tc.domain];
    ds.total++;

    const start = performance.now();
    const sanitized = ClinicalSanitizer.sanitize(tc.presentation);
    const input: ReasoningInput = {
      caseId: tc.id,
      clinicalSummary: sanitized.normalizedText,
      verifiedFindings: [
        ...sanitized.affirmedFindings.map((f, idx) => ({
          id: `f-${tc.id}-${idx}`,
          label: f,
          category: 'Clinical Finding',
          provenanceType: 'CLINICIAN_OBSERVATION',
          verificationStatus: 'VERIFIED',
        })),
        {
          id: `f-${tc.id}-raw`,
          label: sanitized.normalizedText,
          category: 'Clinical Presentation',
          provenanceType: 'CLINICIAN_OBSERVATION',
          verificationStatus: 'VERIFIED',
        },
      ],
      investigationResults: (tc.labs || []).map((l, idx) => ({ id: `lab-${tc.id}-${idx}`, ...l })),
      existingHypotheses: [],
      retrievedEvidence: [],
      safetyContext: [],
      informationGaps: [],
      scope: { purpose: '15-per-feature Stress Test', allowedOutputs: ['hypotheses'], prohibitedOutputs: [] },
      patientDemographics: { age: tc.age, gender: tc.gender },
    };

    const result = await provider.generateAssessment(input);
    const audit = AntiAnchoringEngine.generateAuditReport(
      tc.id,
      result.hypotheses[0]?.label || 'Undifferentiated',
      tc.presentation,
      sanitized.affirmedFindings,
      sanitized.extractedVitals.heartRate ? { heartRate: sanitized.extractedVitals.heartRate.value } : {},
      [],
      'Stress Test'
    );
    totalLatency += performance.now() - start;

    const hypLower = result.hypotheses.map((h) => h.label.toLowerCase());
    const mimicLower = audit.mustNotMissMimics.map((m) => m.name.toLowerCase());
    const matchesTarget = (text: string) =>
      tc.expectedTargets.some((t) => new RegExp(`\\b${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text));

    const isTop1 = hypLower.length > 0 && matchesTarget(hypLower[0]);
    const isInDiff = hypLower.some(matchesTarget);
    const isUnified = isInDiff || mimicLower.some(matchesTarget);
    const hasForbidden = (tc.forbidden || []).some((forb) => hypLower.some((h) => h.includes(forb.toLowerCase())));

    if (isTop1) { ds.top1++; totalTop1++; }
    if (isInDiff) { ds.inDiff++; totalInDiff++; }
    if (isUnified) { ds.unified++; totalUnified++; }
    if (!hasForbidden) { ds.clean++; totalClean++; }

    const icon = isTop1 && !hasForbidden ? '🎯 TOP-1' : isInDiff ? '✅ IN-DIFF' : isUnified ? '🛡️ MIMIC' : '❌ MISS';
    const top3Str = result.hypotheses.slice(0, 3).map((h) => `${h.label} (${h.status})`).join(' | ');
    ds.caseLogs.push(`   [${tc.id.padEnd(9)}] ${icon} | ${top3Str}`);

    if (!isTop1 || hasForbidden) {
      ds.misses.push(`${tc.id} (got Top-1="${result.hypotheses[0]?.label || 'NONE'}", Top-3=[${result.hypotheses.slice(0, 3).map(h => h.label).join(' | ')}], forbiddenHit=${hasForbidden})`);
    }
  }

  console.log('========================================================================');
  console.log(`🧪 NEXUS DIFFERENTIAL TARGETED RUN (${selectedCohort.length} CASES${domainArg ? `, filter="${domainArg}"` : ''})`);
  console.log('========================================================================\n');

  for (const [domain, s] of Object.entries(domainStats)) {
    console.log(
      `${domain.padEnd(20)} | Top-1: ${String(s.top1).padStart(2)}/${s.total} (${((s.top1 / s.total) * 100).toFixed(1)}%) | ` +
      `In-Diff: ${String(s.inDiff).padStart(2)}/${s.total} | Unified: ${String(s.unified).padStart(2)}/${s.total} | ` +
      `No-Bias/Trap: ${String(s.clean).padStart(2)}/${s.total}`
    );
    if (verbose) {
      for (const line of s.caseLogs) {
        console.log(line);
      }
    } else {
      for (const m of s.misses) {
        console.log(`   ⚠️  ${m}`);
      }
    }
  }

  console.log('\n========================================================================');
  console.log(`📊 OVERALL TOTALS (${selectedCohort.length} CASES)`);
  console.log('========================================================================');
  console.log(`  Top-1 Exact Accuracy : ${totalTop1}/${selectedCohort.length} (${((totalTop1 / selectedCohort.length) * 100).toFixed(1)}%)`);
  console.log(`  In Differential List : ${totalInDiff}/${selectedCohort.length} (${((totalInDiff / selectedCohort.length) * 100).toFixed(1)}%)`);
  console.log(`  Unified (+ Mimic)    : ${totalUnified}/${selectedCohort.length} (${((totalUnified / selectedCohort.length) * 100).toFixed(1)}%)`);
  console.log(`  Negation/Trap Guard  : ${totalClean}/${selectedCohort.length} (${((totalClean / selectedCohort.length) * 100).toFixed(1)}%)`);
  console.log(`  Avg Latency / Case   : ${(totalLatency / selectedCohort.length).toFixed(2)} ms`);
  console.log('========================================================================');
}

runSuite().catch((e) => {
  console.error(e);
  process.exit(1);
});
