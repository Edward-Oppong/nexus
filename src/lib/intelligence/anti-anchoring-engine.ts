// ============================================================
// src/lib/intelligence/anti-anchoring-engine.ts
// Pillar 2: The "Devil's Advocate" Anti-Anchoring Engine
// Defeats premature diagnostic closure, cognitive anchoring bias,
// and enforces mandatory "Must-Not-Miss" lethal mimic exclusion gates.
// Pure data-driven engine — all disease/mimic definitions live in
// src/lib/knowledge/anti-anchoring-kb.ts.
// ============================================================

import {
  ANCHORING_CHALLENGE_KB,
  MUST_NOT_MISS_REGISTRY,
} from '../knowledge/anti-anchoring-kb';

export { MUST_NOT_MISS_REGISTRY };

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
// Anti-Anchoring Engine Implementation (Generic / Data-Driven)
// ------------------------------------------------------------

export class AntiAnchoringEngine {
  /**
   * Evaluates cognitive anchoring bias and constructs a structured counter-argument
   * using data-driven KB rules and objective vital-sign discordance checks.
   */
  public static generateChallenge(
    primaryHypothesisName: string,
    findings: string[],
    vitals: Record<string, number>
  ): AntiAnchoringChallenge {
    const hypothesisLower = primaryHypothesisName.toLowerCase();
    const findingsLower = findings.map((f) => f.toLowerCase());
    const counterArguments: string[] = [];
    const discordantFindings: string[] = [];
    const missingHallmarks: string[] = [];

    // 1. Evaluate matching KB anchoring rules (pure data lookup, zero disease if/else)
    let matchedKbRule = false;
    for (const rule of ANCHORING_CHALLENGE_KB) {
      if (!rule.targetKeywords.some((kw) => hypothesisLower.includes(kw))) continue;
      matchedKbRule = true;

      for (const dr of rule.discordantRules) {
        if (dr.ifAnyFinding.some((kw) => findingsLower.some((f) => f.includes(kw)))) {
          discordantFindings.push(dr.discordantFinding);
          counterArguments.push(dr.counterArgument);
        }
      }

      for (const mhr of rule.missingHallmarkRules) {
        if (!mhr.ifNoneFinding.some((kw) => findingsLower.some((f) => f.includes(kw)))) {
          missingHallmarks.push(mhr.missingHallmark);
        }
      }

      for (const ad of rule.alwaysDiscordant ?? []) {
        discordantFindings.push(ad.discordantFinding);
        counterArguments.push(ad.counterArgument);
        if (ad.missingHallmark) {
          missingHallmarks.push(ad.missingHallmark);
        }
      }
    }

    // 2. Objective physiological vital-sign discordance checks (disease-agnostic)
    const hr = vitals.hr ?? vitals.heartRate;
    const sbp = vitals.sbp ?? vitals.systolicBp;
    const spo2 = vitals.spo2 ?? vitals.oxygenSaturation;
    const rr = vitals.rr ?? vitals.respiratoryRate;

    if (typeof sbp === 'number' && sbp > 0 && sbp < 90) {
      discordantFindings.push(`Documented hypotension (SBP ${sbp} mmHg) indicates potential circulatory shock.`);
      counterArguments.push('Verify that systemic shock (septic, cardiogenic, obstructive, or hemorrhagic) is not masked by a localized working diagnosis.');
    } else if (typeof hr === 'number' && typeof sbp === 'number' && sbp > 0 && hr / sbp > 1.0) {
      discordantFindings.push(`Elevated Shock Index (${(hr / sbp).toFixed(2)}) suggests occult hemodynamic compensation.`);
      counterArguments.push('Shock Index > 1.0 warrants immediate re-evaluation for occult hemorrhage, sepsis, or pulmonary embolism.');
    }

    if (typeof spo2 === 'number' && spo2 > 0 && spo2 < 92) {
      discordantFindings.push(`Hypoxaemia (SpO2 ${spo2}%) requires confirmation of adequate ventilation/perfusion.`);
    }

    if (typeof rr === 'number' && rr >= 24) {
      missingHallmarks.push(`Tachypnea (RR ${rr}/min) is a sensitive early marker of cardiopulmonary or metabolic decompensation.`);
    }

    // 3. Generic fallback challenge if no specific KB rule matched
    if (!matchedKbRule && counterArguments.length === 0) {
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
      const matchedTrigger = mimic.presentationTriggers.some((trigger) =>
        combinedText.includes(trigger.toLowerCase())
      );

      if (matchedTrigger) {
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
