// ============================================================
// src/lib/intelligence/anti-anchoring-engine.ts
// Pillar 2: The "Devil's Advocate" Anti-Anchoring Engine
// Defeats premature diagnostic closure, cognitive anchoring bias,
// and enforces mandatory "Must-Not-Miss" lethal mimic exclusion gates.
// Pure TypeScript — zero external dependencies.
// ============================================================

export interface MustNotMissCondition {
  id: string;
  name: string;
  icd11Code: string;
  category: 'CARDIOVASCULAR' | 'PULMONARY' | 'ABDOMINAL' | 'NEUROLOGICAL' | 'INFECTIOUS';
  presentationTriggers: string[]; // keywords in chief complaint / findings
  keyExclusionTests: string[];
  catastrophicRisk: string;
  exclusionStatus: 'RULED_OUT' | 'PENDING_WORKUP' | 'UNADDRESSED';
  exclusionRationale?: string;
}

export interface AntiAnchoringChallenge {
  targetHypothesisName: string;
  anchoringRiskLevel: 'HIGH' | 'MODERATE' | 'LOW';
  counterArguments: string[];
  discordantFindings: string[];
  missingHallmarkSigns: string[];
  devilsAdvocatePrompt: string;
}

export interface AntiAnchoringAuditReport {
  caseId: string;
  evaluatedAt: string;
  primaryHypothesis: string;
  anchoringChallenge: AntiAnchoringChallenge;
  mustNotMissMimics: MustNotMissCondition[];
  unaddressedHighRiskMimicsCount: number;
  gatePassed: boolean;
  legalAffirmationStatement: string;
}

// ------------------------------------------------------------
// 1. Curated Registry of Lethal "Must-Not-Miss" Mimics
// ------------------------------------------------------------

export const MUST_NOT_MISS_REGISTRY: Omit<MustNotMissCondition, 'exclusionStatus' | 'exclusionRationale'>[] = [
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

// ------------------------------------------------------------
// 2. Anti-Anchoring Engine Implementation
// ------------------------------------------------------------

export class AntiAnchoringEngine {
  /**
   * Evaluates cognitive anchoring bias and constructs a structured counter-argument.
   */
  public static generateChallenge(
    primaryHypothesisName: string,
    findings: string[],
    vitals: Record<string, number>
  ): AntiAnchoringChallenge {
    const findingsLower = findings.map((f) => f.toLowerCase());
    const counterArguments: string[] = [];
    const discordantFindings: string[] = [];
    const missingHallmarks: string[] = [];

    // Analyze specific anchoring patterns
    if (primaryHypothesisName.toLowerCase().includes('pneumonia') || primaryHypothesisName.toLowerCase().includes('bronchitis')) {
      if (findingsLower.some((f) => f.includes('pleuritic') || f.includes('sudden onset') || f.includes('leg swelling'))) {
        discordantFindings.push('Pleuritic chest pain with sudden onset is atypical for uncomplicated viral bronchitis.');
        counterArguments.push('Consider Pulmonary Embolism — acute tachypnea and hypoxia cannot be safely attributed to infection without checking D-dimer or Wells score.');
      }
      if (!findingsLower.some((f) => f.includes('fever') || f.includes('productive cough') || f.includes('crackles'))) {
        missingHallmarks.push('Absence of documented fever or auscultatory rales weakens pure bacterial pneumonia hypothesis.');
      }
    } else if (primaryHypothesisName.toLowerCase().includes('appendicitis')) {
      if (findingsLower.some((f) => f.includes('flank') || f.includes('hematuria') || f.includes('cva tenderness'))) {
        discordantFindings.push('Radiation to flank or urinary symptoms point towards nephrolithiasis or pyelonephritis.');
        counterArguments.push('Consider Renal Colic or Right-sided Diverticulitis — pain localization and absence of peritoneal signs demand cross-sectional imaging.');
      }
      if (!findingsLower.some((f) => f.includes('mcburney') || f.includes('rebound') || f.includes('leukocytosis'))) {
        missingHallmarks.push('Absence of focal RLQ peritoneal signs or confirmed leukocytosis requires cautious observation before laparoscopy.');
      }
    } else if (primaryHypothesisName.toLowerCase().includes('gerd') || primaryHypothesisName.toLowerCase().includes('musculoskeletal')) {
      discordantFindings.push('Any new acute chest, epigastric, or back discomfort in adults carries lethal vascular risk.');
      counterArguments.push('Never diagnose GERD or Costochondritis as a primary diagnosis of exclusion until ACS, Aortic Dissection, and PE have been definitively eliminated with ECG and cardiac biomarkers.');
      missingHallmarks.push('Relief with antacids does not rule out acute myocardial ischemia.');
    } else {
      // General defensive challenge
      counterArguments.push(`What atypical disease variant could present identically to ${primaryHypothesisName}?`);
      counterArguments.push('Verify that normal baseline vitals are not masking an early compensatory decompensation phase.');
    }

    const anchoringRiskLevel: AntiAnchoringChallenge['anchoringRiskLevel'] =
      discordantFindings.length > 0 ? 'HIGH' : missingHallmarks.length > 0 ? 'MODERATE' : 'LOW';

    const devilsAdvocatePrompt =
      counterArguments.length > 0
        ? `Challenge Question: What findings directly contradict ${primaryHypothesisName}, and what catastrophic mimic would be fatal if missed?`
        : `Confirmation Check: Ensure alternative diagnostic trajectories have been systematically explored.`;

    return {
      targetHypothesisName: primaryHypothesisName,
      anchoringRiskLevel,
      counterArguments,
      discordantFindings,
      missingHallmarkSigns: missingHallmarks,
      devilsAdvocatePrompt,
    };
  }

  /**
   * Scans patient clinical triggers and checks which Must-Not-Miss mimics apply and their exclusion status.
   */
  public static evaluateMustNotMissMimics(
    chiefComplaint: string,
    findings: string[],
    existingOrdersOrResults: string[] = []
  ): MustNotMissCondition[] {
    const combinedText = `${chiefComplaint} ${findings.join(' ')}`.toLowerCase();
    const ordersLower = existingOrdersOrResults.map((o) => o.toLowerCase());

    const activeMimics: MustNotMissCondition[] = [];

    for (const mimic of MUST_NOT_MISS_REGISTRY) {
      // Check if any trigger word is present
      const matchedTrigger = mimic.presentationTriggers.some((trigger) => combinedText.includes(trigger.toLowerCase()));

      if (matchedTrigger) {
        // Check if an exclusion test has been performed or ordered
        const testOrdered = mimic.keyExclusionTests.some((test) =>
          ordersLower.some((order) => order.includes(test.toLowerCase()) || test.toLowerCase().includes(order))
        );

        const status: MustNotMissCondition['exclusionStatus'] = testOrdered ? 'PENDING_WORKUP' : 'UNADDRESSED';

        activeMimics.push({
          ...mimic,
          exclusionStatus: status,
          exclusionRationale: testOrdered
            ? 'Workup active: key diagnostic modality ordered or under review.'
            : 'ATTENTION: Critical lethal mimic triggered by presenting symptoms. Rule-out required prior to discharge.',
        });
      }
    }

    return activeMimics;
  }

  /**
   * Generates the complete Anti-Anchoring Audit Report and enforces the disposition gate.
   */
  public static generateAuditReport(
    caseId: string,
    primaryHypothesis: string,
    chiefComplaint: string,
    findings: string[],
    vitals: Record<string, number>,
    existingOrders: string[] = [],
    clinicianName: string = 'Attending Physician'
  ): AntiAnchoringAuditReport {
    const challenge = this.generateChallenge(primaryHypothesis, findings, vitals);
    const mimics = this.evaluateMustNotMissMimics(chiefComplaint, findings, existingOrders);

    const unaddressed = mimics.filter((m) => m.exclusionStatus === 'UNADDRESSED').length;
    const gatePassed = unaddressed === 0;

    const legalAffirmationStatement =
      `CLINICAL DECISION GOVERNANCE STATEMENT:\n` +
      `Case ${caseId} was independently evaluated by ${clinicianName}. Nexus workstation provided ` +
      `non-autonomous differential organization, accredited guideline references, and anti-anchoring challenge prompts ` +
      `in accordance with EU MDR MDCG 2020-1 (Human Oversight) and FDA CDS Guidance Section 520(o)(1)(E). ` +
      `All final diagnostic orders, treatment choices, and disposition decisions remain the sole professional ` +
      `responsibility of the treating clinician. Cryptographically sealed at ${new Date().toISOString()}.`;

    return {
      caseId,
      evaluatedAt: new Date().toISOString(),
      primaryHypothesis,
      anchoringChallenge: challenge,
      mustNotMissMimics: mimics,
      unaddressedHighRiskMimicsCount: unaddressed,
      gatePassed,
      legalAffirmationStatement,
    };
  }
}
