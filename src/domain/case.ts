// ============================================================
// src/domain/case.ts
// Phase 6D: Central Case Entity & State Lifecycle
// ============================================================

export type CaseStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'ANALYZING'
  | 'PRELIMINARY'
  | 'REVIEW_REQUIRED'
  | 'CLINICIAN_REVIEW'
  | 'DECISION_RECORDED'
  | 'RESOLVED'
  // Exception states
  | 'UNCERTAIN'
  | 'CONTRADICTORY'
  | 'SAFETY_REVIEW'
  | 'INSUFFICIENT_DATA'
  | 'OUT_OF_SCOPE';

// CaseState is an alias for CaseStatus for backward compatibility
export type CaseState = CaseStatus;

export type CasePriority = 'ROUTINE' | 'HIGH' | 'URGENT';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';

export interface Case {
  id: string;
  organizationId: string;
  patientId: string;
  encounterId?: string;
  caseNumber: string; // e.g. "CASE-10482"
  title: string;      // Clinical presentation/problem, NOT premature diagnosis
  status: CaseStatus;
  priority: CasePriority;
  openedAt: string;
  closedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SyntheticPatient {
  id: string;
  syntheticIdentifier: string;
  age: number;
  gender: 'Female' | 'Male' | 'Other';
  encounterNumber: string;
  encounterType: 'Outpatient encounter' | 'Inpatient admission' | 'Emergency evaluation' | 'Consultation';
  encounterDate: string;
  allergiesCount: number;
  activeMedicationsCount: number;
  allergies: Array<{ allergen: string; severity: 'Mild' | 'Moderate' | 'Severe'; reaction: string }>;
  medications: Array<{ name: string; dosage: string; frequency: string; route: string }>;
}

export interface CaseOverview {
  id: string;
  patient: SyntheticPatient;
  state: CaseState;
  priority: Priority;
  assignedClinician: string;
  assignedTeam: string[];
  lastUpdate: string;
  safetyIssueCount: number;
  gapsCount: number;
  hypothesesCount: number;
}

// ----------------------------------------------------------
// Lightweight ClinicalCase — used by scripts, walkthrough,
// and interoperability (FHIR export). Not the full
// FullSyntheticCase used by CaseContext.
// ----------------------------------------------------------
export interface ClinicalCase {
  overview: {
    id: string;
    title: string;
    chiefComplaint: string;
    priority: string;
    status: string;
    assignedClinician: string;
    createdAt: string;
    updatedAt: string;
    patient: {
      syntheticIdentifier: string;
      encounterNumber: string;
      age: number;
      gender: string;
      allergies: Array<{ allergen: string; severity: string; reaction: string }>;
      medications: Array<{ name: string; dose?: string; dosage?: string; frequency?: string; route?: string }>;
    };
  };
  chiefComplaint: string;
  historyOfPresentIllness: string;
  findings: import('./finding').ClinicalFinding[];
  hypotheses: Array<{
    id: string;
    title: string;
    status: string;
    statusDetail?: string;
    supportingFindingIds: string[];
    contradictingFindingIds: string[];
    informationGapIds: string[];
    clinicalReviewStatus?: 'Pending Review' | 'Accepted' | 'Rejected';
    rationale?: string;
  }>;
  investigations: Array<{
    id: string;
    testName: string;
    priority: string;
    status: string;
    rationale: string;
    result?: string;
  }>;
  safetyIssues: Array<{ id: string; description: string; severity: string }>;
  informationGaps: Array<{ id: string; testName: string; priority: string; whyItMatters: string }>;
  uncertainty: {
    overallState: string;
    primaryReason: string;
    dataCompleteness?: string;
    evidenceConsistency?: string;
  };
  timeline: Array<{ event: string; timestamp: string }>;
  vitalSigns: Array<{ parameter: string; value: string; unit: string; timestamp: string }>;
}
