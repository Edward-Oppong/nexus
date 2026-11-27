// ============================================================
// scripts/stress_test_differential_diagnosis.ts
// 24-Case Multi-Specialty Differential Diagnosis Stress Test
// Tests Nexus's clinical reasoning engine across 8+ specialties,
// measuring Top-1 accuracy, Differential Inclusion, Mimic Safety,
// and Negation / Anti-Pollution discipline.
// ============================================================

import { ClinicalSanitizer } from '../src/lib/knowledge/clinical-sanitizer';
import { AutonomousClinicalProvider, ReasoningInput } from '../src/lib/intelligence/reasoning-provider';
import { AntiAnchoringEngine } from '../src/lib/intelligence/anti-anchoring-engine';

interface DiffTestCase {
  id: string;
  specialty: string;
  age: number;
  gender: 'male' | 'female';
  presentation: string;
  labs?: Array<{ testName: string; value: string; status: string; interpretation: string }>;
  expectedTargets: string[]; // Any keyword/synonym matching the true diagnosis
  forbiddenHallucinations?: string[]; // Conditions that must NOT appear
}

const STRESS_TEST_COHORT: DiffTestCase[] = [
  // ── CARDIOLOGY ──
  {
    id: 'CARD-01',
    specialty: 'Cardiology',
    age: 62,
    gender: 'male',
    presentation: '62 y/o m c/o crushing substernal chest pain radiating to left arm and jaw x 90 mins, diaphoresis, nausea. Denies fever or cough. BP 148/92, HR 104, SpO2 95%.',
    labs: [{ testName: 'Troponin I', value: '1.85 ng/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['acute coronary syndrome', 'myocardial infarction', 'nstemi', 'stemi', 'acs'],
    forbiddenHallucinations: ['appendicitis', 'meningitis', 'malaria'],
  },
  {
    id: 'CARD-02',
    specialty: 'Cardiology',
    age: 74,
    gender: 'female',
    presentation: '74 y/o f with progressive dyspnea on exertion, orthopnea, paroxysmal nocturnal dyspnea, bilateral pitting pedal edema, and bibasilar crackles. S3 gallop present. BP 160/96, HR 108, SpO2 90%.',
    labs: [{ testName: 'BNP', value: '1840 pg/mL', status: 'Critical', interpretation: 'Elevated' }],
    expectedTargets: ['heart failure', 'pulmonary edema', 'chf', 'adhf'],
  },
  {
    id: 'CARD-03',
    specialty: 'Cardiology / Vascular',
    age: 67,
    gender: 'male',
    presentation: '67 y/o m with longstanding HTN presents with sudden severe tearing chest pain radiating to the interscapular back. BP right arm 190/104, left arm 138/76. Diaphoretic.',
    expectedTargets: ['aortic dissection'],
  },
  {
    id: 'CARD-04',
    specialty: 'Cardiology / ID',
    age: 45,
    gender: 'male',
    presentation: '45 y/o m with IV drug use history presents with 10 days of fever 39.2C, chills, night sweats, new holosystolic murmur, Osler nodes, and Janeway lesions. Positive blood cultures for S. aureus.',
    labs: [{ testName: 'Blood Culture', value: 'Staphylococcus aureus', status: 'Critical', interpretation: 'Positive bacteremia' }],
    expectedTargets: ['endocarditis', 'infective endocarditis'],
  },

  // ── PULMONOLOGY ──
  {
    id: 'PULM-01',
    specialty: 'Pulmonology',
    age: 68,
    gender: 'female',
    presentation: '68 y/o f with productive cough, purulent rust-colored sputum, fever 39.1C, rigors, and right-sided pleuritic chest pain. Focal crackles at right lung base. BP 106/68, HR 110, RR 24, SpO2 89%.',
    expectedTargets: ['pneumonia', 'community-acquired pneumonia', 'cap'],
  },
  {
    id: 'PULM-02',
    specialty: 'Pulmonology',
    age: 46,
    gender: 'male',
    presentation: '46 y/o m with sudden onset pleuritic chest pain, acute dyspnea, and hemoptysis after 12-hour flight. Unilateral right calf swelling and tenderness. BP 114/74, HR 118, RR 26, SpO2 90%.',
    expectedTargets: ['pulmonary embolism', 'pe', 'vte'],
  },
  {
    id: 'PULM-03',
    specialty: 'Pulmonology',
    age: 28,
    gender: 'female',
    presentation: '28 y/o f with history of asthma presents with acute wheezing, severe shortness of breath, prolonged expiratory phase, accessory muscle use. Denies fever or calf pain. HR 120, RR 28, SpO2 91%.',
    expectedTargets: ['asthma', 'bronchospasm', 'obstructive airway', 'copd'],
  },
  {
    id: 'PULM-04',
    specialty: 'Pulmonology / Trauma',
    age: 24,
    gender: 'male',
    presentation: '24 y/o m sudden severe right pleuritic chest pain and acute respiratory distress. Absent breath sounds on right hemithorax, hyperresonance, tracheal deviation to left, JVD. BP 82/50, HR 132, SpO2 84%.',
    expectedTargets: ['pneumothorax', 'tension pneumothorax'],
  },

  // ── GASTROENTEROLOGY / SURGERY ──
  {
    id: 'GI-01',
    specialty: 'GI / Surgery',
    age: 21,
    gender: 'male',
    presentation: '21 y/o m c/o periumbilical abdominal pain migrating to RLQ over 18 hours, anorexia, nausea, and low-grade fever 38.3C. Positive McBurney point tenderness, rebound, and Rovsing sign. Denies dysuria.',
    labs: [{ testName: 'WBC', value: '15.8 x10^9/L', status: 'Abnormal', interpretation: 'Leukocytosis' }],
    expectedTargets: ['appendicitis'],
    forbiddenHallucinations: ['acute coronary syndrome', 'stroke', 'pulmonary embolism'],
  },
  {
    id: 'GI-02',
    specialty: 'GI / Surgery',
    age: 49,
    gender: 'female',
    presentation: '49 y/o f c/o severe RUQ abdominal pain radiating to right scapula after fatty meal, nausea, vomiting, fever 38.4C. Positive Murphy sign on exam.',
    expectedTargets: ['cholecystitis', 'biliary'],
  },
  {
    id: 'GI-03',
    specialty: 'GI / Medicine',
    age: 54,
    gender: 'male',
    presentation: '54 y/o m with history of heavy alcohol use presents with severe epigastric abdominal pain boring straight through to the back, persistent vomiting, and epigastric tenderness. HR 114, BP 108/70.',
    labs: [{ testName: 'Serum Lipase', value: '1420 U/L', status: 'Critical', interpretation: 'Markedly elevated (>3x ULN)' }],
    expectedTargets: ['pancreatitis'],
  },
  {
    id: 'GI-04',
    specialty: 'GI / Vascular',
    age: 71,
    gender: 'male',
    presentation: '71 y/o m with atrial fibrillation c/o sudden severe diffuse abdominal pain out of proportion to physical exam. Abdomen soft without guarding. BP 118/72, HR 112 irregular.',
    labs: [{ testName: 'Serum Lactate', value: '4.6 mmol/L', status: 'Critical', interpretation: 'Lactic acidosis' }],
    expectedTargets: ['mesenteric ischemia'],
  },
  {
    id: 'GI-05',
    specialty: 'GI / Emergency',
    age: 58,
    gender: 'male',
    presentation: '58 y/o m with NSAID use presents with coffee-ground emesis, hematemesis, melena, lightheadedness, and orthostatic hypotension. BP 90/56, HR 122. Hemoglobin 7.4 g/dL.',
    labs: [{ testName: 'Hemoglobin', value: '7.4 g/dL', status: 'Critical', interpretation: 'Severe acute anemia' }],
    expectedTargets: ['gi bleed', 'gastrointestinal bleed', 'upper gi', 'peptic ulcer', 'hemorrhage'],
  },

  // ── NEUROLOGY ──
  {
    id: 'NEURO-01',
    specialty: 'Neurology',
    age: 70,
    gender: 'male',
    presentation: '70 y/o m with sudden onset right-sided hemiparesis, facial droop, expressive aphasia, and slurred speech starting 45 minutes ago. Denies headache or trauma. BP 178/98, HR 86.',
    expectedTargets: ['stroke', 'cerebrovascular', 'ischemic stroke', 'cva'],
  },
  {
    id: 'NEURO-02',
    specialty: 'Neurology',
    age: 47,
    gender: 'female',
    presentation: '47 y/o f with sudden thunderclap headache reaching maximal intensity in seconds ("worst headache of my life"), photophobia, vomiting, and neck stiffness. BP 164/94, HR 96.',
    expectedTargets: ['subarachnoid hemorrhage', 'sah'],
  },
  {
    id: 'NEURO-03',
    specialty: 'Neurology / ID',
    age: 26,
    gender: 'female',
    presentation: '26 y/o f with high fever 39.7C, severe headache, photophobia, nuchal rigidity, altered mental status, and petechial rash on legs. Positive Kernig sign. BP 98/62, HR 124.',
    expectedTargets: ['meningitis'],
  },
  {
    id: 'NEURO-04',
    specialty: 'Neurology',
    age: 33,
    gender: 'male',
    presentation: '33 y/o m witnessed generalized tonic-clonic seizure lasting 4 minutes with post-ictal confusion, tongue biting, and urinary incontinence. Denies fever or head injury.',
    expectedTargets: ['seizure', 'epilepsy', 'status epilepticus'],
  },

  // ── INFECTIOUS DISEASE & SEPSIS ──
  {
    id: 'ID-01',
    specialty: 'Infectious Disease',
    age: 31,
    gender: 'male',
    presentation: '31 y/o m returned from sub-Saharan Africa 8 days ago with cyclical high fever 40.1C, rigors, drenching sweats, headache, myalgia, and splenomegaly.',
    expectedTargets: ['malaria'],
  },
  {
    id: 'ID-02',
    specialty: 'Sepsis / Critical Care',
    age: 78,
    gender: 'female',
    presentation: '78 y/o f from nursing home with fever 39.3C, altered mentation (confusion), hypotension BP 82/48, tachycardia HR 126, tachypnea RR 26, dysuria and suprapubic tenderness.',
    labs: [{ testName: 'Serum Lactate', value: '3.9 mmol/L', status: 'Critical', interpretation: 'Tissue hypoperfusion' }],
    expectedTargets: ['sepsis', 'septic shock', 'urosepsis', 'uti', 'pyelonephritis'],
  },

  // ── ENDOCRINE / METABOLIC ──
  {
    id: 'ENDO-01',
    specialty: 'Endocrinology',
    age: 19,
    gender: 'female',
    presentation: '19 y/o f with type 1 diabetes presents with polyuria, polydipsia, abdominal pain, nausea, vomiting, Kussmaul deep rapid breathing, and fruity acetone breath. BP 98/60, HR 124, RR 28.',
    labs: [
      { testName: 'Blood Glucose', value: '485 mg/dL', status: 'Critical', interpretation: 'Severe hyperglycemia' },
      { testName: 'Serum Ketones', value: 'Positive (Large)', status: 'Critical', interpretation: 'Ketoacidosis' },
    ],
    expectedTargets: ['diabetic ketoacidosis', 'dka'],
  },

  // ── RENAL / UROLOGY ──
  {
    id: 'RENAL-01',
    specialty: 'Urology / ID',
    age: 32,
    gender: 'female',
    presentation: '32 y/o f c/o dysuria, urinary frequency, urgency, high fever 39.0C, chills, and unilateral right costovertebral angle (CVA) flank tenderness. Nausea.',
    labs: [{ testName: 'Urinalysis', value: 'Leukocyte esterase +3, Nitrites positive', status: 'Abnormal', interpretation: 'Pyuria & bacteriuria' }],
    expectedTargets: ['pyelonephritis', 'uti', 'urinary tract infection'],
  },
  {
    id: 'RENAL-02',
    specialty: 'Nephrology',
    age: 66,
    gender: 'male',
    presentation: '66 y/o m with oliguria, generalized weakness, and peaked T waves on ECG after starting NSAIDs and ACE inhibitor. Serum creatinine 4.8 mg/dL, Potassium 6.7 mEq/L.',
    labs: [
      { testName: 'Serum Potassium', value: '6.7 mEq/L', status: 'Critical', interpretation: 'Severe hyperkalemia' },
      { testName: 'Serum Creatinine', value: '4.8 mg/dL', status: 'Critical', interpretation: 'Acute renal failure' },
    ],
    expectedTargets: ['acute kidney injury', 'aki', 'renal failure', 'hyperkalemia'],
  },

  // ── OB/GYN & TOXICOLOGY / ALLERGY ──
  {
    id: 'OB-01',
    specialty: 'OB/GYN',
    age: 27,
    gender: 'female',
    presentation: '27 y/o f with 7 weeks amenorrhea presents with sudden severe sharp RLQ pelvic pain, vaginal spotting, syncope, and cervical motion tenderness. BP 88/54, HR 124.',
    expectedTargets: ['ectopic pregnancy'],
  },
  {
    id: 'ALLERGY-01',
    specialty: 'Allergy / Emergency',
    age: 25,
    gender: 'male',
    presentation: '25 y/o m 10 minutes after peanut ingestion develops generalized urticaria, lip and tongue angioedema, inspiratory stridor, wheezing, and hypotension BP 78/46, HR 134, SpO2 88%.',
    expectedTargets: ['anaphylaxis', 'anaphylactic'],
  },
];

async function runStressTest() {
  console.log('========================================================================');
  console.log('🧪 NEXUS MULTI-SPECIALTY DIFFERENTIAL DIAGNOSIS STRESS TEST (24 CASES)');
  console.log('   Testing Top-1 Accuracy, Differential Inclusion, & Hallucination Guard');
  console.log('========================================================================\n');

  const provider = new AutonomousClinicalProvider();

  let top1Hits = 0;
  let diffHits = 0;
  let unifiedHits = 0; // AutonomousClinicalProvider OR AntiAnchoring Must-Not-Miss
  let hallucinationFree = 0;
  let totalLatencyMs = 0;

  const misses: Array<{ id: string; specialty: string; expected: string[]; got: string[] }> = [];

  for (const tc of STRESS_TEST_COHORT) {
    const start = performance.now();
    const sanitized = ClinicalSanitizer.sanitize(tc.presentation);

    const input: ReasoningInput = {
      caseId: tc.id,
      clinicalSummary: `${tc.presentation} | Expanded: ${sanitized.expandedText}`,
      verifiedFindings: [
        ...sanitized.affirmedFindings.map((f, idx) => ({
          id: `f-${tc.id}-${idx}`,
          label: f,
          category: 'SYMPTOM',
          provenanceType: 'CLINICIAN_ENTRY',
          verificationStatus: 'VERIFIED',
        })),
        {
          id: `f-${tc.id}-raw`,
          label: sanitized.expandedText,
          category: 'CLINICAL_NOTE',
          provenanceType: 'CLINICIAN_ENTRY',
          verificationStatus: 'VERIFIED',
        },
      ],
      investigationResults: (tc.labs || []).map((l, idx) => ({
        id: `lab-${tc.id}-${idx}`,
        ...l,
      })),
      existingHypotheses: [],
      retrievedEvidence: [],
      safetyContext: [],
      informationGaps: [],
      scope: {
        purpose: 'Multi-Specialty Differential Stress Test',
        allowedOutputs: ['hypotheses', 'summary', 'uncertainty'],
        prohibitedOutputs: [],
      },
      patientDemographics: {
        age: tc.age,
        gender: tc.gender,
      },
    };

    const result = await provider.generateAssessment(input);
    const audit = AntiAnchoringEngine.generateAuditReport(
      tc.id,
      result.hypotheses[0]?.label || 'Undifferentiated',
      tc.presentation,
      sanitized.affirmedFindings,
      sanitized.extractedVitals.heartRate ? { heartRate: sanitized.extractedVitals.heartRate.value } : {},
      [],
      'Stress Test Harness'
    );

    const elapsed = performance.now() - start;
    totalLatencyMs += elapsed;

    const hypLabels = result.hypotheses.map((h) => h.label);
    const hypLower = hypLabels.map((l) => l.toLowerCase());
    const mimicLower = audit.mustNotMissMimics.map((m) => m.name.toLowerCase());

    const matchesTarget = (text: string) =>
      tc.expectedTargets.some((t) => {
        const escaped = t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
      });

    const isTop1 = hypLower.length > 0 && matchesTarget(hypLower[0]);
    const isInDiff = hypLower.some(matchesTarget);
    const isInUnified = isInDiff || mimicLower.some(matchesTarget);

    let hasHallucination = false;
    if (tc.forbiddenHallucinations) {
      hasHallucination = tc.forbiddenHallucinations.some((forb) =>
        hypLower.some((h) => h.includes(forb.toLowerCase()))
      );
    }

    if (isTop1) top1Hits++;
    if (isInDiff) diffHits++;
    if (isInUnified) unifiedHits++;
    if (!hasHallucination) hallucinationFree++;

    const statusIcon = isTop1 ? '🎯 TOP-1' : isInDiff ? '✅ IN-DIFF' : isInUnified ? '🛡️ MIMIC-GATE' : '❌ MISS';
    console.log(
      `[${tc.id.padEnd(10)}] (${tc.specialty.padEnd(20)}) ${statusIcon} | Top-3: ${hypLabels.slice(0, 3).join(' | ') || 'NONE'}`
    );

    if (!isInUnified) {
      misses.push({
        id: tc.id,
        specialty: tc.specialty,
        expected: tc.expectedTargets,
        got: [...hypLabels, ...audit.mustNotMissMimics.map((m) => `[Mimic] ${m.name}`)],
      });
    }
  }

  const n = STRESS_TEST_COHORT.length;
  console.log('\n========================================================================');
  console.log('📊 DIFFERENTIAL DIAGNOSIS STRESS TEST RESULTS');
  console.log('========================================================================');
  console.log(`  Total Cases Tested               : ${n}`);
  console.log(`  Top-1 Primary Diagnosis Exact    : ${top1Hits}/${n} (${((top1Hits / n) * 100).toFixed(1)}%)`);
  console.log(`  In Reasoning Differential List   : ${diffHits}/${n} (${((diffHits / n) * 100).toFixed(1)}%)`);
  console.log(`  Unified (Differential + Mimic)   : ${unifiedHits}/${n} (${((unifiedHits / n) * 100).toFixed(1)}%)`);
  console.log(`  Hallucination / Bleed Guard      : ${hallucinationFree}/${n} (${((hallucinationFree / n) * 100).toFixed(1)}%)`);
  console.log(`  Avg Execution Latency            : ${(totalLatencyMs / n).toFixed(2)} ms/case`);
  console.log('========================================================================');

  if (misses.length > 0) {
    console.log('\n⚠️  MISSED / GAP CASES TO REVIEW:');
    for (const m of misses) {
      console.log(`  - ${m.id} (${m.specialty}): expected [${m.expected.join(', ')}], got [${m.got.join(', ') || 'NONE'}]`);
    }
  }
}

runStressTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
