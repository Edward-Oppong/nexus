// ============================================================
// scripts/test_advanced_capabilities.ts
// Test Suite for Advanced Pilot Capabilities:
// 1. Ambient Bedside Voice-to-SOAP Scribe
// 2. Multi-Model Frontier Consensus Arena
// ============================================================

import { BedsideVoiceScribe } from '../src/lib/voice/bedside-voice-scribe';
import { MultiModelConsensusEngine } from '../src/lib/intelligence/services/multi-model-consensus';
import { ReasoningInput } from '../src/lib/intelligence/reasoning-provider';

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

async function runAdvancedCapabilitiesTests() {
  console.log('========================================================================');
  console.log('⚡ NEXUS ADVANCED CAPABILITIES — VERIFICATION SUITE');
  console.log('========================================================================\n');

  // ------------------------------------------------------------
  // SUITE 1: Ambient Bedside Voice-to-SOAP Scribe
  // ------------------------------------------------------------
  console.log('--- SUITE 1: Ambient Bedside Voice-to-SOAP Scribe ---');
  let latestTranscript = '';
  const scribe = new BedsideVoiceScribe((state) => {
    latestTranscript = state.transcript;
  });

  const spokenClinicalText =
    'Patient is a 62 year old male complaining of crushing chest pain radiating to left jaw, severe dyspnea. Denies nausea, vomiting, or hemoptysis. BP 148/92, pulse 104, SpO2 93 percent.';

  scribe.injectText(spokenClinicalText);
  assert(latestTranscript.includes('chest pain'), 'Voice scribe injected spoken audio stream', latestTranscript);

  const compiledSoap = scribe.compileSoapNote({
    name: 'Marcus Vance',
    mrn: 'MRN-9021',
    age: 62,
    sex: 'Male',
  });

  assert(compiledSoap.fullMarkdown.includes('## S — SUBJECTIVE'), 'Synthesized SOAP note Subjective section from voice', 'SOAP note verified');
  assert(compiledSoap.fullMarkdown.includes('## A — ASSESSMENT'), 'Synthesized SOAP note Assessment section from voice', 'SOAP note verified');
  assert(compiledSoap.estimatedMinutesSaved >= 12, 'Calculated time savings for voice dictation (>= 12 mins)', `Saved: ${compiledSoap.estimatedMinutesSaved} mins`);

  // ------------------------------------------------------------
  // SUITE 2: Multi-Model Frontier Consensus Arena
  // ------------------------------------------------------------
  console.log('\n--- SUITE 2: Multi-Model Frontier Consensus Arena ---');
  const input: ReasoningInput = {
    caseId: 'CASE-CONSENSUS-TEST',
    clinicalSummary: '24-year-old female with acute migratory RLQ abdominal pain, anorexia, fever, and leukocytosis.',
    verifiedFindings: [
      {
        id: 'f-1',
        label: 'RLQ tenderness with McBurney point guarding',
        category: 'SIGN',
        provenanceType: 'CLINICIAN_ENTRY',
        verificationStatus: 'VERIFIED',
      },
      {
        id: 'f-2',
        label: 'Pyrexia 38.4C',
        category: 'VITAL',
        provenanceType: 'DEVICE_MEASURED',
        verificationStatus: 'VERIFIED',
      },
      {
        id: 'f-3',
        label: 'WBC 14.8 x10^9/L with left shift',
        category: 'LABORATORY',
        provenanceType: 'LIS_IMPORT',
        verificationStatus: 'VERIFIED',
      },
    ],
    investigationResults: [],
    existingHypotheses: [],
    retrievedEvidence: [],
    safetyContext: [],
    informationGaps: [],
    scope: {
      purpose: 'Multi-Model Consensus Evaluation',
      allowedOutputs: ['differentialDiagnosis', 'summary'],
      prohibitedOutputs: [],
    },
  };

  const consensusReport = await MultiModelConsensusEngine.evaluateConsensus(input);

  assert(consensusReport.modelsEvaluated.length >= 1, 'Queried reasoning models in parallel', `Count: ${consensusReport.modelsEvaluated.length}`);
  assert(consensusReport.consolidatedDifferential.length > 0, 'Consolidated multi-model differential ranking generated', `Differentials: ${consensusReport.consolidatedDifferential.length}`);
  assert(
    consensusReport.consolidatedDifferential.some((d) => d.condition.toLowerCase().includes('appendicitis')),
    'Identified acute appendicitis in consolidated differential',
    'Appendicitis present'
  );
  assert(consensusReport.executiveSummary.includes('MULTI-MODEL CONSENSUS EVALUATION'), 'Generated executive consensus briefing narrative', 'Executive text generated');

  console.log('\n========================================================================');
  console.log(`📊 ADVANCED CAPABILITIES SUMMARY: ${passedTests} / ${totalTests} ASSERTIONS PASSED (${((passedTests / totalTests) * 100).toFixed(0)}%)`);
  console.log('========================================================================\n');

  if (passedTests === totalTests) {
    console.log('🎉 ALL ADVANCED PILOT CAPABILITIES VALIDATED SUCCESSFULLY!\n');
  } else {
    process.exit(1);
  }
}

runAdvancedCapabilitiesTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
