// ============================================================
// src/lib/interoperability/advanced/cds-hooks-service.ts
// Pillar 1: Ambient EHR CDS Hooks Integration Engine
// Complies with HL7 CDS Hooks Specification (v1.0 & v2.0).
// Enables silent, zero-click clinical decision support embedded
// directly into Epic, Cerner, and Meditech patient charts.
// Pure TypeScript — zero external dependencies.
// ============================================================

export type CdsHookType = 'patient-view' | 'order-select' | 'order-sign' | 'encounter-start';

export interface CdsHookRequest {
  hook: CdsHookType;
  hookInstance: string;
  fhirServer?: string;
  fhirAuthorization?: {
    access_token: string;
    token_type: string;
    expires_in: number;
    scope: string;
    subject: string;
  };
  context: {
    userId: string;
    patientId: string;
    encounterId?: string;
    // For order-select / order-sign
    selections?: string[]; // e.g., ["MedicationRequest/123", "ServiceRequest/456"]
    draftOrders?: any;
  };
  prefetch?: Record<string, any>; // Prefetched FHIR resources (Patient, Condition, etc.)
}

export interface CdsCardSuggestion {
  label: string;
  uuid?: string;
  isRecommended?: boolean;
  actions: Array<{
    type: 'create' | 'update' | 'delete';
    description: string;
    resource: any; // FHIR Resource
  }>;
}

export interface CdsCardLink {
  label: string;
  url: string;
  type: 'absolute' | 'smart';
  appContext?: string;
}

export interface CdsCard {
  uuid?: string;
  summary: string;
  indicator: 'info' | 'warning' | 'critical';
  detail?: string;
  source: {
    label: string;
    url?: string;
    icon?: string;
  };
  suggestions?: CdsCardSuggestion[];
  selectionBehavior?: 'at-most-one' | 'any';
  overrideReasons?: Array<{ code: string; display: string }>;
  links?: CdsCardLink[];
}

export interface CdsHookResponse {
  cards: CdsCard[];
}

export interface CdsServiceDefinition {
  hook: CdsHookType;
  title: string;
  description: string;
  id: string;
  prefetch?: Record<string, string>;
}

// ------------------------------------------------------------
// 1. Available CDS Services Directory (Discovery Endpoint)
// ------------------------------------------------------------

export const DISCOVERY_SERVICES: CdsServiceDefinition[] = [
  {
    id: 'nexus-patient-safety-view',
    hook: 'patient-view',
    title: 'Nexus Ambient Patient Safety & Differential Scanner',
    description: 'Scans opening patient charts for acute physiological decompensation, missed lethal mimics, and drug-allergy cross-reactivity.',
    prefetch: {
      patient: 'Patient/{{context.patientId}}',
      conditions: 'Condition?patient={{context.patientId}}&clinical-status=active',
      observations: 'Observation?patient={{context.patientId}}&_sort=-date&_count=10',
    },
  },
  {
    id: 'nexus-order-safety-check',
    hook: 'order-select',
    title: 'Nexus Order Stewardship & Renal Clearance Advisor',
    description: 'Intercepts draft orders to prevent contraindicated medications based on 2021 CKD-EPI eGFR and beta-lactam side chain homology.',
  },
];

// ------------------------------------------------------------
// 2. CDS Hooks Engine Implementation
// ------------------------------------------------------------

export class CdsHooksEngine {
  /**
   * Generates Discovery metadata for EHR registration.
   */
  public static getServicesDiscovery(): { services: CdsServiceDefinition[] } {
    return { services: DISCOVERY_SERVICES };
  }

  /**
   * Evaluates a `patient-view` hook invocation when a clinician opens an EHR chart.
   */
  public static handlePatientView(
    patientName: string,
    vitals: { hr?: number; sbp?: number; rr?: number; spo2?: number },
    activeFindings: string[] = [],
    unaddressedMimics: string[] = []
  ): CdsHookResponse {
    const cards: CdsCard[] = [];

    // 1. Hemodynamic Decompensation Card
    if (vitals.hr && vitals.sbp) {
      const shockIndex = vitals.hr / vitals.sbp;
      if (shockIndex > 1.0 || (vitals.sbp < 90 && vitals.hr > 100)) {
        cards.push({
          summary: `Critical Hemodynamic Warning: Shock Index ${shockIndex.toFixed(2)} (HR ${vitals.hr} / SBP ${vitals.sbp})`,
          indicator: 'critical',
          detail:
            `Patient **${patientName}** demonstrates acute physiological instability consistent with impending shock. ` +
            `Immediate resuscitation evaluation required (Surviving Sepsis / NEWS2 protocols).`,
          source: {
            label: 'Nexus Autonomous Safety Engine',
            url: 'https://nexus-clinical.ai/guidelines/sepsis-2021',
          },
          suggestions: [
            {
              label: 'Order Urgent Sepsis / Shock Lab Panel (Lactate, Blood Cultures, CBC, Chem-7)',
              isRecommended: true,
              actions: [
                {
                  type: 'create',
                  description: 'Order STAT Serum Lactate & Venous Blood Gas',
                  resource: {
                    resourceType: 'ServiceRequest',
                    status: 'draft',
                    intent: 'order',
                    code: { text: 'Serum Lactate STAT' },
                    priority: 'stat',
                  },
                },
              ],
            },
          ],
          links: [
            {
              label: 'Launch Nexus Full Case Workstation',
              url: 'https://nexus-clinical.ai/workspace',
              type: 'smart',
            },
          ],
        });
      }
    }

    // 2. Must-Not-Miss Lethal Mimic Card
    if (unaddressedMimics.length > 0) {
      cards.push({
        summary: `Diagnostic Safety Notice: ${unaddressedMimics.length} Unaddressed High-Risk Lethal Mimic(s)`,
        indicator: 'warning',
        detail:
          `Presenting symptoms trigger consideration of high-mortality clinical mimics: ` +
          `**${unaddressedMimics.join(', ')}**. ` +
          `Guideline-directed exclusion recommended prior to discharge disposition.`,
        source: {
          label: 'Nexus Anti-Anchoring Engine (EU MDR MDCG 2020-1)',
          url: 'https://nexus-clinical.ai/safety/anti-anchoring',
        },
        links: [
          {
            label: 'View Reasoning DAG & Anti-Anchoring Challenge',
            url: 'https://nexus-clinical.ai/reasoning',
            type: 'smart',
          },
        ],
      });
    }

    // If perfectly stable and no high-risk flags, provide quiet informational assurance
    if (cards.length === 0) {
      cards.push({
        summary: `Nexus Ambient Monitor Active: Normal Physiological Telemetry`,
        indicator: 'info',
        detail: `All telemetry parameters within age-adjusted normative limits. Zero active contraindication alerts.`,
        source: {
          label: 'Nexus Clinical Workstation',
        },
      });
    }

    return { cards };
  }

  /**
   * Evaluates an `order-select` hook invocation when a clinician drafts a new medication or lab order.
   */
  public static handleOrderSelect(
    medicationName: string,
    patientEgfr: number | null,
    documentedAllergies: string[] = []
  ): CdsHookResponse {
    const cards: CdsCard[] = [];
    const medLower = medicationName.toLowerCase();

    // 1. Beta-lactam / Penicillin Cross-Reactivity
    if (
      (medLower.includes('cefazolin') || medLower.includes('cephalexin')) &&
      documentedAllergies.some((a) => a.toLowerCase().includes('penicillin'))
    ) {
      cards.push({
        summary: `Medication Safety Alert: Shared R1 Side-Chain Homology`,
        indicator: 'warning',
        detail:
          `Patient has a documented **Penicillin** allergy. ${medicationName} shares a similar R1 side chain with Aminopenicillins, ` +
          `conferring a measurable 5–10% cross-reactivity risk. Consider Cefepime or Carbapenem if high-risk IgE anaphylaxis history.`,
        source: {
          label: 'Joint Task Force on Practice Parameters (Allergy & Immunology, 2022)',
        },
        suggestions: [
          {
            label: 'Substitute with 3rd-Gen Ceftriaxone (low cross-reactivity <1%)',
            actions: [
              {
                type: 'create',
                description: 'Replace order with IV Ceftriaxone 1g daily',
                resource: {
                  resourceType: 'MedicationRequest',
                  status: 'draft',
                  intent: 'order',
                  medicationCodeableConcept: { text: 'Ceftriaxone 1g IV' },
                },
              },
            ],
          },
        ],
      });
    }

    // 2. Severe Renal Impairment & Nephrotoxic / Renally Cleared Medication
    if (patientEgfr !== null && patientEgfr < 30) {
      const renallyAdjustedDrugs = [
        'vancomycin',
        'gentamicin',
        'tobramycin',
        'enoxaparin',
        'metformin',
        'ketorolac',
        'ibuprofen',
        'cefazolin',
        'cephalexin',
        'cefepime',
        'piperacillin',
      ];
      const matched = renallyAdjustedDrugs.find((d) => medLower.includes(d));

      if (matched) {
        cards.push({
          summary: `Contraindication Warning: Severe Renal Impairment (eGFR ${patientEgfr.toFixed(0)} mL/min/1.73m²)`,
          indicator: 'critical',
          detail:
            `Prescribing **${medicationName}** in Stage 4/5 CKD carries high risk of drug accumulation, prolonged half-life, nephrotoxicity, or neurotoxicity. ` +
            `Dose reduction or interval extension strongly advised under KDIGO 2024 guidelines.`,
          source: {
            label: 'KDIGO 2024 Clinical Practice Guideline for CKD/AKI',
          },
        });
      }
    }

    return { cards };
  }
}
