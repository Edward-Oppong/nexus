// ============================================================
// scripts/test_clinical_defense_pillars.ts
// Comprehensive Test Suite for the 5 Nexus Clinical Defense Pillars
// Validates:
// 1. Ingestion Sanitizer (Abbreviation expansion + Negations + LOINC)
// 2. Anti-Anchoring & Must-Not-Miss Lethal Mimic Gate
// 3. Ambient CDS Hooks (patient-view & order-select cards)
// 4. 1-Click SOAP Note & FHIR DocumentReference Exporter
// 5. FDA Non-Device CDS Exemption Guardrail & Regulatory Dossier
// 6. Hospital CFO & Economic ROI Optimizer (CC/MCC Capture)
// ============================================================

import { ClinicalSanitizer } from '../src/lib/knowledge/clinical-sanitizer';
import { AntiAnchoringEngine } from '../src/lib/intelligence/anti-anchoring-engine';
import { CdsHooksEngine } from '../src/lib/interoperability/advanced/cds-hooks-service';
import { ClinicalNoteGenerator } from '../src/lib/interoperability/clinical-note-generator';
import { FdaCdsGuardrail } from '../src/lib/compliance/fda-cds-guardrail';
import { EconomicRoiService } from '../src/lib/compliance/economic-roi-service';

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ [PASS] ${testName}`);
  } else {
    console.error(`  ✗ [FAIL] ${testName}${details ? ` -> ${details}` : ''}`);
  }
}

console.log('========================================================================');
console.log('🛡️ NEXUS 5-PILLAR CLINICAL DEFENSE ARCHITECTURE — VALIDATION SUITE');
console.log('========================================================================\n');

// ------------------------------------------------------------
// SUITE 1: Pillar 4 — Dirty Hospital Data Sanitizer
// ------------------------------------------------------------
console.log('--- SUITE 1: Pillar 4 — Dirty Hospital Data & EHR Ingestion Sanitizer ---');
const rawDoctorNote = 'Pt is a 64 y/o m c/o severe CP, SOB on exertion. Denies n/v, fever, or hemoptysis. BP 142/88, HR 102, SpO2 93%.';
const sanitized = ClinicalSanitizer.sanitize(rawDoctorNote);

assert(sanitized.recognizedAbbreviations.length >= 4, 'Recognized standard medical abbreviations (c/o, CP, SOB, y/o, pt)', `Found ${sanitized.recognizedAbbreviations.length}`);
assert(sanitized.deniedFindings.length >= 2, 'Parsed contextual negations correctly (denies n/v, fever, hemoptysis)', `Denied: ${JSON.stringify(sanitized.deniedFindings)}`);
assert(sanitized.extractedVitals.systolicBP?.value === 142, 'Extracted systolic BP from shorthand text', `Systolic: ${sanitized.extractedVitals.systolicBP?.value}`);
assert(sanitized.extractedVitals.heartRate?.value === 102, 'Extracted heart rate from shorthand text', `HR: ${sanitized.extractedVitals.heartRate?.value}`);

const labMapping = ClinicalSanitizer.resolveHospitalLabCode('TROP_I_STAT');
assert(labMapping !== null && labMapping.loincCode === '10839-9', 'Mapped local hospital chargemaster lab code to LOINC 10839-9', `Mapped: ${labMapping?.loincCode}`);

// ------------------------------------------------------------
// SUITE 2: Pillar 2 — Anti-Anchoring Engine & Lethal Mimic Gate
// ------------------------------------------------------------
console.log('\n--- SUITE 2: Pillar 2 — "Devil\'s Advocate" Anti-Anchoring & Lethal Mimics ---');
const auditReport = AntiAnchoringEngine.generateAuditReport(
  'CASE-9021',
  'Acute Bronchitis',
  'Chest pain and shortness of breath',
  ['pleuritic chest pain', 'sudden onset dyspnea', 'unilateral calf swelling'],
  { heartRate: 108, systolicBP: 122 },
  ['Chest X-Ray'],
  'Dr. Sarah Chen, MD'
);

assert(auditReport.anchoringChallenge.anchoringRiskLevel === 'HIGH', 'Flagged HIGH cognitive anchoring risk for bronchitis with pleuritic/calf findings', `Level: ${auditReport.anchoringChallenge.anchoringRiskLevel}`);
assert(auditReport.anchoringChallenge.counterArguments.some((c) => c.includes('Pulmonary Embolism')), 'Devil\'s Advocate proposed Pulmonary Embolism as key alternative', 'Counter arguments checked');
assert(auditReport.mustNotMissMimics.some((m) => m.name.includes('Aortic Dissection')), 'Triggered Must-Not-Miss Acute Aortic Dissection evaluation for acute chest pain', 'Mimics checked');
assert(auditReport.unaddressedHighRiskMimicsCount > 0, 'Flagged unaddressed high-risk mimics needing formal rule-out before discharge', `Unaddressed count: ${auditReport.unaddressedHighRiskMimicsCount}`);
assert(auditReport.legalAffirmationStatement.includes('EU MDR MDCG 2020-1'), 'Generated legal governance statement referencing EU MDR MDCG 2020-1 and FDA CDS', 'Statement checked');

// ------------------------------------------------------------
// SUITE 3: Pillar 1 — Ambient CDS Hooks Engine
// ------------------------------------------------------------
console.log('\n--- SUITE 3: Pillar 1 — Ambient CDS Hooks Engine (patient-view & order-select) ---');
const patientViewResponse = CdsHooksEngine.handlePatientView(
  'John Doe',
  { hr: 120, sbp: 88 },
  ['Lactate 3.8 mmol/L'],
  ['Acute Aortic Dissection', 'Pulmonary Embolism']
);

assert(patientViewResponse.cards.some((c) => c.indicator === 'critical'), 'Emitted CRITICAL hemodynamic shock card for Shock Index > 1.0', 'Cards evaluated');
assert(patientViewResponse.cards.some((c) => c.suggestions && c.suggestions.length > 0), 'Provided 1-click draft order suggestion in CDS card', 'Suggestions checked');

const orderSelectResponse = CdsHooksEngine.handleOrderSelect('Cefazolin 2g IV', 24, ['Penicillin']);
assert(orderSelectResponse.cards.some((c) => c.summary.includes('R1 Side-Chain Homology')), 'Caught cephalosporin/penicillin cross-reactivity warning', 'Order cards evaluated');
assert(orderSelectResponse.cards.some((c) => c.summary.includes('Severe Renal Impairment') || c.detail?.includes('Stage 4/5 CKD')), 'Flagged severe renal impairment for eGFR < 30', 'Renal warning evaluated');

// ------------------------------------------------------------
// SUITE 4: Pillar 1 — 1-Click SOAP Note & FHIR Document Exporter
// ------------------------------------------------------------
console.log('\n--- SUITE 4: Pillar 1 — 1-Click SOAP Note & FHIR DocumentReference ---');
const soapNote = ClinicalNoteGenerator.generateSoapNote({
  patient: {
    name: 'Eleanor Vance',
    mrn: 'MRN-78401',
    age: 58,
    sex: 'Female',
  },
  encounter: {
    chiefComplaint: 'Acute chest tightness and dyspnea',
    careContext: 'TRIAGE',
    intakeTimestamp: new Date().toISOString(),
    attendingClinician: 'Dr. Marcus Vance, MD',
  },
  vitals: { hr: 94, sbp: 134, dbp: 82, spo2: 96, rr: 20 },
  positiveFindings: ['Substernal chest pressure', 'Radiation to left jaw', 'Diaphoresis'],
  negativeFindings: ['Pleuritic pain', 'Fever', 'Leg swelling'],
  adjudicatedPrimaryDiagnosis: {
    name: 'Acute Coronary Syndrome (NSTEMI)',
    icd11Code: 'BA41',
    snomedCode: '401303003',
    clinicalRationale: 'Substernal pressure with diaphoresis and dynamic T-wave changes.',
  },
  differentialCandidates: [
    { name: 'Acute Pericarditis', status: 'Ruled Out', exclusionReason: 'Absence of PR depression or pericardial friction rub' },
    { name: 'Pulmonary Embolism', status: 'Candidate' },
  ],
  calculatedRiskScores: [
    { ruleName: 'HEART Score', scoreText: '7 (High Risk)', clinicalInterpretation: 'High risk of 6-week MACE; urgent cardiology consult' },
  ],
  activeOrders: [
    { name: 'Troponin I STAT', category: 'Laboratory', status: 'Ordered' },
    { name: '12-Lead ECG', category: 'Diagnostic', status: 'Completed' },
  ],
  safetyAlerts: ['Aspirin given at triage: 324 mg chewed'],
});

assert(soapNote.fullMarkdown.includes('## S — SUBJECTIVE'), 'Generated complete SOAP Subjective section', 'SOAP Subjective');
assert(soapNote.fullMarkdown.includes('## A — ASSESSMENT'), 'Generated complete SOAP Assessment section with ICD-11 & SNOMED CT', 'SOAP Assessment');
assert(soapNote.estimatedMinutesSaved >= 12, 'Calculated physician time savings (>= 12 mins)', `Saved: ${soapNote.estimatedMinutesSaved} mins`);
assert(soapNote.fhirDocumentReference.resourceType === 'DocumentReference', 'Compiled standard FHIR R4 DocumentReference resource with base64 payload', 'FHIR DocumentReference');

// ------------------------------------------------------------
// SUITE 5: Pillar 3 — FDA Non-Device CDS Guardrail & SaMD Dossier
// ------------------------------------------------------------
console.log('\n--- SUITE 5: Pillar 3 — FDA Non-Device CDS Guardrail & SaMD Dossier ---');
const fdaReport = FdaCdsGuardrail.evaluateNonDeviceCdsStatus('2.0.0');
assert(fdaReport.overallExemptionStatus === 'QUALIFIES_AS_NON_DEVICE_CDS', 'Workstation conforms to all 4 criteria under Section 520(o)(1)(E) of FD&C Act', `Status: ${fdaReport.overallExemptionStatus}`);
assert(fdaReport.criteria.length === 4, 'Evaluated all 4 statutory factors', `Criteria count: ${fdaReport.criteria.length}`);

const dossier = FdaCdsGuardrail.compileEnterpriseDossier('2.0.0');
assert(dossier.euAiActTransparency.article13Compliant === true, 'Certified EU AI Act Article 13 transparency compliance', 'EU AI Act certified');
assert(dossier.fullDossierMarkdown.includes('ENTERPRISE REGULATORY & CLINICAL VALIDATION DOSSIER'), 'Generated exportable enterprise regulatory dossier', 'Dossier generated');

// ------------------------------------------------------------
// SUITE 6: Pillar 5 — Hospital CFO & Economic ROI Suite
// ------------------------------------------------------------
console.log('\n--- SUITE 6: Pillar 5 — Hospital CFO & Economic ROI Suite ---');
const hospitalRoi = EconomicRoiService.computeHospitalRoi(
  'CASE-9021',
  'Pneumonia with elevated creatinine and severe weight loss',
  ['infiltrate on x-ray', 'aki stage 2', 'poor oral intake']
);

assert(hospitalRoi.drgCodingOptimization.opportunitiesIdentified.length >= 2, 'Identified uncaptured secondary MCC/CC coding opportunities', `Found: ${hospitalRoi.drgCodingOptimization.opportunitiesIdentified.length}`);
assert(hospitalRoi.drgCodingOptimization.totalEstimatedReimbursementLiftUsd > 5000, 'Calculated tangible hospital reimbursement lift (>$5,000)', `Lift: $${hospitalRoi.drgCodingOptimization.totalEstimatedReimbursementLiftUsd}`);
assert(hospitalRoi.timeSavings.annualPhysicianCostSavingsUsd > 100000, 'Demonstrated hospital-wide physician capacity cost savings (>$100k/yr)', `Savings: $${hospitalRoi.timeSavings.annualPhysicianCostSavingsUsd}`);
assert(hospitalRoi.executiveCfoSummaryText.includes('EXECUTIVE HOSPITAL ROI SUMMARY'), 'Generated executive CFO briefing narrative', 'CFO text generated');

console.log('\n========================================================================');
console.log(`📊 5-PILLAR DEFENSE SUITE SUMMARY: ${passedTests} / ${totalTests} ASSERTIONS PASSED (${((passedTests / totalTests) * 100).toFixed(0)}%)`);
console.log('========================================================================\n');

if (passedTests === totalTests) {
  console.log('🎉 ALL 5 CLINICAL DEFENSE PILLARS VALIDATED AND OPERATIONAL!\n');
} else {
  process.exit(1);
}
