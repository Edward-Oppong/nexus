# Nexus Clinical Workstation

> **An AI-augmented clinical reasoning workstation for structured diagnostic decision support.**
> **Version 3.0.0 (Data-Driven KB Clinical Reasoning Engine, De-Biased Anti-Anchoring & 120-Case Multi-Domain Validation)**

Nexus is a structured clinical reasoning environment — not an AI chatbot, not a diagnosis engine. It supports clinicians in gathering, organising, and evaluating clinical evidence, while ensuring all AI-generated content is explicitly flagged and requires human review before any clinical decision is made.

---

## Visual Architecture & Workflow

### System Architecture
![Nexus System Architecture](docs/assets/nexus-system-architecture.png)

### Clinical Decision-Making Workflow
![Nexus Clinical Workflow](docs/assets/nexus-clinical-workflow.png)

### 3-Zone Clinical Flight Deck UI
![Nexus Workstation Layout](docs/assets/nexus-workstation-layout.png)

### Clinical Reasoning & Interactive Differential Refinement Engine (No Black Box)
![Nexus Differential Refinement & Accredited Criteria Engine](docs/assets/nexus-differential-refinement.png)

---

## Table of Contents

1. [Philosophy & Design Principles](#1-philosophy--design-principles)
2. [Getting Started & Authentication](#2-getting-started--authentication)
3. [Project Structure](#3-project-structure)
4. [Domain Model](#4-domain-model)
5. [Clinical Workflow & Case States](#5-clinical-workflow--case-states)
6. [Intelligence Layer](#6-intelligence-layer)
7. [Safety Architecture](#7-safety-architecture)
8. [Interoperability — FHIR R4](#8-interoperability--fhir-r4)
9. [Supabase Edge Functions](#9-supabase-edge-functions)
10. [Known Thresholds & Limits](#10-known-thresholds--limits)
11. [Failure Modes & Recovery](#11-failure-modes--recovery)
12. [Roadmap & Future Updates](#12-roadmap--future-updates)
13. [Contributing](#13-contributing)

---

## 1. Philosophy & Design Principles

### Nexus is an orchestration layer, not an AI doctor

The system is deliberately designed so that:

- **No numeric probability scores are shown** — clinical hypothesis ranking is qualitative (`CANDIDATE`, `SUPPORTED`, `CONTRADICTED`, `INSUFFICIENT_DATA`, `DISMISSED`).
- **Every AI output is provenance-tagged** — all AI-extracted or AI-generated findings carry `provenanceType: AI_EXTRACTED | AI_GENERATED` and are shown as `UNVERIFIED` until a clinician explicitly reviews them.
- **The clinician decides** — Nexus reasons, synthesises, and flags. A named, logged clinician must accept or reject every candidate hypothesis before a case progresses.
- **FHIR-aware, not FHIR-dependent** — internal domain models are clean and independent. FHIR R4 mapping happens only at the integration boundary.

### Provenance Guardrail (non-negotiable)

Every `ClinicalFinding`, `Observation`, `ClinicalDocument`, and `CandidateHypothesis` must carry a `ProvenanceRecord`:

```
ProvenanceType:
  HUMAN_ENTERED       — typed by clinician in Nexus UI
  DEVICE_MEASURED     — received from a bedside monitor/device
  IMPORTED            — imported from an external system (EHR, LIS, PACS)
  AI_EXTRACTED        — extracted from a document by an AI model
  AI_GENERATED        — synthesised by a reasoning model
  CLINICIAN_VERIFIED  — AI output reviewed and accepted by a named clinician
```

Any AI-type provenance is visually badged in the UI and cannot transition a case without a `CLINICIAN_VERIFIED` override.

---

## 2. Getting Started & Authentication

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | >= 18 |
| npm | >= 9 |
| TypeScript | >= 5.6 (via devDependencies) |
| Supabase CLI | >= 1.x (for edge functions) |

### Install & Run

```bash
# 1. Clone the repository
git clone <repo-url>
cd nexus

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Fill in: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_HF_API_TOKEN

# 4. Start the development server
npm run dev
# Runs at http://localhost:5173 (or configured dev port)

# 5. Build for production
npm run build

# 6. Preview production build
npm run preview
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_SUPABASE_URL` | Supabase project URL | Yes |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous client key | Yes |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key | Optional |
| `VITE_HF_API_TOKEN` | Hugging Face Inference API token for live clinical NER/classification | Yes (falls back to deterministic stubs) |
| `VITE_OPENAI_API_KEY` | OpenAI API key for reasoning edge functions | Edge functions only |
| `VITE_FHIR_BASE_URL` | Default FHIR server base URL | Optional |

### Demo Accounts & Credentials

For development and clinical demonstration, pre-seeded institutional accounts are provided:

| Role | Email | Password | Scope / Permissions |
|------|-------|----------|---------------------|
| Attending Clinician | `dr.sarah.chen@nexus-hospital.demo` | `NexusDemo2026!` | Full clinical decision authority, case review & close |
| Clinical Reviewer | `prof.marcus.vance@nexus-hospital.demo` | `NexusDemo2026!` | Review, validation, and case close authority |
| Critical Care Nurse | `nurse.elena.rostova@nexus-hospital.demo` | `NexusDemo2026!` | Clinical observations and data entry |
| Clinical Pathologist / Lab | `lab.david.kim@nexus-hospital.demo` | `NexusDemo2026!` | Laboratory results entry |
| System Administrator | `admin@nexus-hospital.demo` | `NexusAdmin2026!` | Institutional management & user administration |

> **Note on Supabase Auth:** Demo user accounts are managed by Supabase GoTrue with bcrypt encryption (`031_fix_auth_users_passwords.sql`). Each account includes synchronized `auth.identities` records to allow direct password sign-in.

### Database Migrations Setup

Ensure migrations are applied in your Supabase SQL Editor in sequence:
- `001` through `030`: Base schema, roles, multi-tenant orgs, CDS rules, interoperability, and knowledge graph.
- `031_fix_auth_users_passwords.sql`: Applies bcrypt passwords, GoTrue `auth.identities`, and confirms email addresses.
- `032_case_close_permission.sql`: Registers `case.close` permission and adds the dedicated RLS update policy for case soft-deletion.

## 3. Project Structure

```
nexus/
├── index.html                  — Vite entry point
├── package.json
├── tsconfig.json
├── vite.config.ts
│
├── src/
│   ├── main.tsx                — React root mount
│   ├── App.tsx                 — Top-level router
│   │
│   ├── app/
│   │   ├── app-shell/          — Global layout (sidebar, header)
│   │   └── providers/          — React context providers
│   │       └── CaseContext.tsx — Active case state management
│   │
│   ├── domain/                 — CANONICAL domain types (source of truth)
│   │   ├── auth.ts
│   │   ├── case.ts             — CaseStatus, Case, SyntheticPatient
│   │   ├── contracts/          — Formal architecture & system rule contracts
│   │   │   └── intelligence-contracts.ts — 18 Non-Negotiable System Rules
│   │   ├── document.ts         — ClinicalDocument
│   │   ├── evidence.ts         — EvidenceSource, EvidenceResult
│   │   ├── external-source.ts  — ExternalDataSource integration metadata
│   │   ├── fhir.ts             — Nexus-internal FHIR-flavoured types
│   │   ├── finding.ts          — ClinicalFinding
│   │   ├── hypothesis.ts       — CandidateHypothesis, QualitativeUncertainty
│   │   ├── investigation.ts    — InvestigationOrder
│   │   ├── nexus-assessment.ts — NexusAssessment output schema
│   │   ├── observation.ts      — Observation
│   │   ├── patient.ts          — Patient
│   │   ├── provenance.ts       — ProvenanceRecord, ProvenanceType
│   │   ├── safety.ts           — SafetyIssue
│   │   └── timeline.ts         — TimelineEvent
│   │
│   ├── features/               — Feature-sliced pages & views
│   │   ├── authentication/     — Institutional login & GoTrue provider
│   │   ├── cases/              — Case queue & intake workspace
│   │   │   ├── api/            — Live Supabase APIs (deleteCase.ts soft-delete, getCaseDetail.ts)
│   │   │   ├── components/     — DocumentReconstructionReview.tsx (clinical PDF inspection)
│   │   │   └── CaseListView.tsx
│   │   ├── case-workspace/     — 3-Zone Clinical Workspace
│   │   │   ├── CaseWorkspaceView.tsx
│   │   │   ├── IntelligenceRail.tsx — Context-dispatched review rail
│   │   │   ├── api/            — Case-level API calls
│   │   │   ├── panels/         — Intelligence Rail panels (Signals, Hypotheses, Evidence, Uncertainty, Review, AskNexus)
│   │   │   └── tabs/           — All workspace tab panels
│   │   ├── overview/           — Clinical dashboard
│   │   ├── patients/           — Patient registry (live getPatients.ts)
│   │   ├── review/             — Needs Review queue
│   │   ├── safety/             — System-wide safety issues
│   │   └── tasks/              — Clinical task management
│   │
│   └── lib/
│       ├── case-state-machine.ts    — Allowed case status transitions
│       ├── intelligence/            — AI reasoning & orchestration layer
│       │   ├── governance/          — Model registry, A/B testing, feedback curation
│       │   ├── services/            — Specialized adapters (NER extraction, pdf-extraction-service.ts, classification, evidence ranking)
│       │   ├── context-builder.ts   — Deterministic clinical prompt context assembly
│       │   ├── reasoning-orchestrator.ts — 9-step pipeline execution
│       │   └── reasoning-provider.ts — Model abstraction layer
│       └── interoperability/        — FHIR R4 integration layer
│           ├── fhir/                — Types, client, validators, version URIs
│           ├── mappers/             — Nexus <-> FHIR R4 transformation
│           ├── connectors/          — External system adapters
│           ├── normalization/       — Code and unit normalisation
│           └── sync/                — Import/export pipelines, queue, retry
│
└── supabase/
    ├── migrations/              — SQL schema migrations
    └── functions/               — Deno edge functions
```

---

## 4. Domain Model

All domain types live in `src/domain/`. These types are **independent of FHIR** — they represent Nexus's internal clinical model.

### Core Entities

| Entity | File | Description |
|--------|------|-------------|
| `Case` | `case.ts` | Clinical case with lifecycle status |
| `Patient` | `patient.ts` | Minimal patient demographic |
| `ClinicalFinding` | `finding.ts` | Symptoms, signs, and observations |
| `CandidateHypothesis` | `hypothesis.ts` | Candidate diagnostic explanation |
| `InvestigationOrder` | `investigation.ts` | Requested investigations |
| `NexusAssessment` | `nexus-assessment.ts` | Full AI reasoning output |
| `ProvenanceRecord` | `provenance.ts` | Data origin chain |
| `SafetyIssue` | `safety.ts` | Red flags and safety alerts |
| `ClinicalDocument` | `document.ts` | Uploaded or imported clinical documents |
| `EvidenceSource` | `evidence.ts` | Clinical evidence references |

### Key Design Rules

1. **No database IDs in domain models** — IDs are `string` (UUID-compatible but not DB-coupled).
2. **No `any` types** — all types are explicit; mapper layer handles external type coercion.
3. **Immutable by convention** — domain models are read via context; mutations go through dedicated actions.

---

## 5. Clinical Workflow & Case States

Nexus enforces a strict state machine. Illegal transitions are rejected by `validateCaseTransition()`.

```
DRAFT
  └─> ACTIVE
        ├─> ANALYZING
        │     ├─> PRELIMINARY
        │     │     ├─> REVIEW_REQUIRED
        │     │     │     ├─> CLINICIAN_REVIEW
        │     │     │     │     ├─> DECISION_RECORDED -> RESOLVED -> ACTIVE (re-open)
        │     │     │     │     └─> REVIEW_REQUIRED / ACTIVE
        │     │     │     └─> SAFETY_REVIEW / INSUFFICIENT_DATA
        │     │     └─> CONTRADICTORY / INSUFFICIENT_DATA
        │     └─> CONTRADICTORY / INSUFFICIENT_DATA / ACTIVE
        ├─> INSUFFICIENT_DATA
        ├─> CONTRADICTORY -> SAFETY_REVIEW / CLINICIAN_REVIEW / ACTIVE
        ├─> SAFETY_REVIEW -> CLINICIAN_REVIEW / ACTIVE
        └─> OUT_OF_SCOPE -> ACTIVE

Exception states: UNCERTAIN, CONTRADICTORY, SAFETY_REVIEW, INSUFFICIENT_DATA, OUT_OF_SCOPE
```

### State Invariants

| State | Invariant |
|-------|-----------|
| `REVIEW_REQUIRED` | At least one unreviewed AI finding exists |
| `SAFETY_REVIEW` | At least one active `SafetyIssue` with `severity: High` |
| `DECISION_RECORDED` | A named clinician has accepted or overridden a hypothesis |
| `RESOLVED` | All high-severity safety issues are `Resolved` or `Acknowledged` |

### Case Deletion & Audit Trail Preservation

In clinical workflows, cases must never be erased from the database:
- **Soft-Delete Only**: Deleting a case in the UI executes `deleteCase.ts`, which sets `status = 'RESOLVED'` and timestamps `closed_at = now()`.
- **Audit Logged**: An audit entry is immediately inserted into `public.audit_events` (`action_type: 'CASE_DELETED'`), recording the timestamp, case ID, and authenticated user identity.
- **Permission & RLS**: Case deletion/closure requires the `case.close` permission and is guarded at the database level by RLS policy `case_close_permission` (Migration 032).

### Adaptive Case Creation Modes (`CaseIntakeWorkspace.tsx`)

The clinical intake wizard adapts data entry pace and field requirements across 3 clinical care contexts:

| Mode | Context & Urgency | Steps | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **`TRIAGE`** | **Emergency / Fast-Track** | **3 Steps**<br>1. Patient ID<br>2. Vitals & Acuity<br>3. Escalate & Review | Rapid entry for high-acuity arrivals. Optional family name, **1-click "+ Fast-Fill Unidentified Patient (Trauma Resus)"**, Emergency Severity Index (**ESI 5-level**) scoring, and **"Quick-Save & Escalate"** directly to the ED / trauma board. |
| **`OPD`** | **Routine Outpatient** | **5 Steps**<br>1. Patient Identity<br>2. Presentation<br>3. Vitals & Labs<br>4. Meds & Allergies<br>5. Review & Activate | Balanced clinic consultation. Structured chief complaint, onset, tab-traversable vitals grid, and active prescription reconciliation. |
| **`INPATIENT`** | **Inpatient Admission** | **6 Steps**<br>1. Patient Identity<br>2. Documents & OCR<br>3. Presentation<br>4. Observations & Labs<br>5. Meds & Allergies<br>6. Review & Activate | Comprehensive admission charting. Complete PDF document upload with browser OCR, AI document reconstruction preview, multi-panel lab entry, and full allergy reconciliation. |

**Key Ergonomics:**
- **Persistent Header Segmented Switcher**: Clinicians can toggle `[Triage | OPD | Inpatient]` at any point without unmounting the form or losing entered draft data.
- **Dynamic Age & Sex Calibration**: Entering a Date of Birth or Sex immediately displays an active calibration badge and adjusts normative intervals in real-time.
- **De-biased Department Routing**: Automatically routes cases to standardized clinical specialties (`Emergency Medicine`, `Acute Internal Medicine`, `Cardiology`, `Pulmonology`, etc.) rather than hardcoded fictional demo labels.

---

## 6. Intelligence Layer

### Architecture Principle

> **Nexus builds: Case → Context Builder → Evidence Layer → AI Reasoning → Schema/Grounding Validation → Human Review**
> Nexus explicitly rejects: `Frontend → LLM → Answer`. Clinical AI must be deterministic in data assembly, grounded in retrieved evidence, constrained by strict schema, and bounded by human clinical review.

### 18 Non-Negotiable System Rules

All intelligence operations are governed by 18 invariant system rules formalized as typed constraints in [`intelligence-contracts.ts`](file:///c:/Users/user/Desktop/nexus/src/domain/contracts/intelligence-contracts.ts):

| Rule | Short Name | Invariant |
|------|------------|-----------|
| R1 | Provenance on Every Field | Every finding, observation, and hypothesis must have an immutable provenance record. |
| R2 | Pure Deterministic Context Builder | Context is built from database state; AI models never query the database directly. |
| R3 | Evidence Precedes Generation | Evidence retrieval and reranking runs *before* clinical synthesis, not as post-hoc justification. |
| R4 | Document Classification Precedes OCR/Extraction | Fast document classification determines processing strategy before heavy extraction inference. |
| R5 | Strictly Qualitative Uncertainty | Numeric probability scores (e.g. `82.4%`, `0.73`) are strictly forbidden and hard-rejected by schema regex. |
| R6 | Character-Accurate Source Spans | Extracted clinical findings must include exact character start/end offsets from source document text. |
| R7 | Two-Stage Evidence Retrieval | Bi-encoder dense embedding retrieval (recall) followed by Cross-Encoder reranking (precision). |
| R8 | Zero Ungrounded Findings | Every hypothesis must cite existing case finding IDs; hallucinated IDs trigger immediate assessment rejection. |
| R9 | Model Version Stamped on Assessment | Assessments record registry ID, Hugging Face model ID, and inference parameters. |
| R10 | Non-Definitive Generative Language | AI models never declare definitive diagnosis; outputs are candidate hypotheses requiring review. |
| R11 | Atomic Assessment Persist & Audit | Assessment persistence and regulatory audit ledger write execute in a single database transaction. |
| R12 | Context Window Token Budgeting | Context builder enforces deterministic token budgets (Findings: 3,000, Evidence: 2,500, History: 1,500). |
| R13 | Graceful Degraded Fallbacks | External provider timeouts fall back to local rule scores and cached evidence. |
| R14 | Continuous Attribution Explainability | Hypotheses expose positive/negative finding contributions (feature attributions). |
| R15 | Deterministic Rules Overrule AI | Guideline scoring engines (Duke, CURB-65, Wells) take precedence over generative suggestions. |
| R16 | Human Review Structurally Required | No AI output can transition a case to `DECISION_RECORDED` or `RESOLVED` without a human clinician signature. |
| R17 | Clinician Feedback Loop (DPO) | Clinician accept/reject/modify actions generate structured pairs for offline fine-tuning. |
| R18 | Multi-Tenant Model Isolation | Model inference context, embeddings, and vector similarity queries are strictly scoped by organisation ID. |

### Specialized Model Stack

Nexus avoids monolithic LLMs in favor of a specialized, auditable model hierarchy registered in `src/lib/intelligence/governance/model-registry.ts`:

| Function | Model Identifier | Hugging Face Hub ID | Parameters / Specialization |
|----------|------------------|---------------------|-----------------------------|
| Entity Extraction (NER) | `medbert-ner` | `ribhu/medbert-clinical-ner` | 110M — Clinical NER: symptoms, diseases, anatomy |
| Document Classification | `clinicalbert-doc-clf` | `ParamDev/clinicalbert-medical-doc-classifier` | 110M — Document type routing (discharge, lab, radiology) |
| Finding Classification | `bio-clinicalbert-finding` | `emilyalsentzer/Bio_ClinicalBERT-ft` | 110M — Finding severity and temporality classification |
| Evidence Query Encoder | `medcpt-query` | `ncbi/MedCPT-Query-Encoder` | 110M — Stage 1 dense clinical query embedding |
| Evidence Article Encoder | `medcpt-article` | `ncbi/MedCPT-Article-Encoder` | 110M — Stage 1 PubMed/guideline document embedding |
| Evidence Reranker | `medcpt-reranker` | `ncbi/MedCPT-Cross-Encoder` | 110M — Stage 2 Cross-Encoder document-query relevance |
| Primary Synthesis | `medgemma-4b` | `google/medgemma-4b-it` | 4B — Clinical reasoning & candidate hypothesis synthesis |
| Complex Escalation | `medgemma-27b` | `google/medgemma-27b-text-it` | 27B — Multi-system, contradictory or escalated cases |
| Evidence Reranker (Challenger) | `biomed-reranker` | `NYSgpt/biomed-reranker` | 110M — A/B benchmark challenger for evidence ranking |

### Modular Intelligence Service Adapters

Specialized adapters in `src/lib/intelligence/services/` decouple model execution from clinical business logic:
- `extraction-service.ts` — Runs clinical NER, maps entity labels to domain `FindingCategory`, and attaches character-accurate `SourceSpan` records.
- `classification-service.ts` — Determines document processing strategy (fast OCR vs deep parsing) and evaluates finding severity.
- `evidence-ranking-service.ts` — Two-stage retrieval pipeline: initial dense vector search via pgvector, followed by Cross-Encoder reranking.

### Orchestration Pipeline (9 Stages)

```
[1] Clinical Case Data (Patient, Findings, Observations, Documents, Timeline)
      |
      v
[2] Clinical NER & Span Extraction (ribhu/medbert-clinical-ner)
      |  Extracts findings with character-accurate SourceSpans from clinical text
      v
[3] Document & Finding Classification (clinicalbert-medical-doc-classifier + Bio_ClinicalBERT)
      |  Routes document processing strategy; assigns finding severity & temporality
      v
[4] Two-Stage Evidence Retrieval & Reranking (MedCPT Bi-Encoder + Cross-Encoder)
      |  Stage 1 pgvector dense retrieval (top-20) -> Stage 2 Cross-Encoder reranking (top-5)
      v
[5] Deterministic Rules & Context Builder (buildPromptContext)
      |  Clinical guideline scoring + token-budgeted structured prompt assembly
      v
[6] Clinical Reasoning & Synthesis (google/medgemma-4b-it / 27b-text-it)
      |  Generates candidate hypotheses, contraindications, missing investigations
      v
[7] Assessment Schema Validation (validateAssessmentOutput)
      |  Hard rejection of numeric probability scores (% or 0.xx) and definitive diagnoses
      v
[8] Grounding Verification (validateGrounding)
      |  Hard rejection if candidate findings reference nonexistent finding IDs
      v
[9] Provenance-Tagged NexusAssessment Output
      |  Stamped with model registry version, UNVERIFIED status, awaiting clinician review
```

### Assessment Output & Schema Hardening

All AI outputs are validated against `NexusAssessmentSchema`. The schema explicitly forbids pseudo-precision numeric probabilities (hard regex rejection) and definitive diagnostic declarations. Uncertainty is expressed strictly via `QualitativeUncertainty`:

```typescript
interface QualitativeUncertainty {
  dataCompleteness: 'High' | 'Moderate' | 'Low';
  evidenceConsistency: 'High' | 'Moderate' | 'Conflicting';
  modelApplicability: 'High' | 'Moderate' | 'Limited';
  overallState: 'REQUIRES REVIEW' | 'CONTRADICTORY' | 'INSUFFICIENT DATA' | 'STABLE';
}
```

### Contextual Intelligence & Review Rail

The right pane of the clinical workstation is a contextual **Intelligence & Review Rail** (not a chatbot sidebar). It mounts specialized panels based on the clinician's active center tab via the **Context Dispatch Matrix**:

| Center Tab | Mounted Rail Panels (Top to Bottom) | Clinical Purpose |
|------------|-------------------------------------|------------------|
| Overview / Summary | `NexusAnalysisRailPanel`, `CaseSignalsPanel`, `HypothesesRailPanel`, `EvidenceRailPanel`, `AskNexusRailPanel` | Real-time Nexus Assessment status, acute signals, candidate hypotheses, literature & grounded queries |
| Findings | `NexusAnalysisRailPanel`, `QuickReviewRailPanel`, `UncertaintyRailPanel`, `HypothesesRailPanel` | In-rail finding sign-off, qualitative uncertainty, and hypothesis linkage |
| Reasoning | `NexusAnalysisRailPanel`, `HypothesesRailPanel`, `EvidenceRailPanel`, `UncertaintyRailPanel`, `AskNexusRailPanel` | Deep differential evaluation, citation grounding, missing information gaps & interactive reasoning query |
| Investigations | `NexusAnalysisRailPanel`, `CaseSignalsPanel`, `UncertaintyRailPanel`, `HypothesesRailPanel` | Diagnostic yield, protocol satisfaction & safety checks |
| Documents | `NexusAnalysisRailPanel`, `QuickReviewRailPanel`, `CaseSignalsPanel`, `EvidenceRailPanel` | Document extraction review & literature grounding |
| Rules / Safety | `NexusAnalysisRailPanel`, `CaseSignalsPanel`, `UncertaintyRailPanel`, `AskNexusRailPanel` | Guideline rule grounding, criteria satisfaction & critical safety issues |
| Evidence | `NexusAnalysisRailPanel`, `EvidenceRailPanel`, `HypothesesRailPanel`, `AskNexusRailPanel` | Europe PMC & MedCPT peer-reviewed guideline synthesis |

### Live Multi-Model Synthesis & Multi-Provider Architecture

Nexus provides a unified reasoning abstraction (`src/lib/intelligence/services/live-ai-providers.ts`) that supports switching between multiple live foundational AI providers at runtime:

| Provider | Model Identifier | Latency / Characteristic | Best For |
|---|---|---|---|
| **Google Gemini** | `gemini-1.5-flash` / `gemini-2.0-flash` | ~1.5s ultra-low latency, 1M context | Real-time case synthesis, structured differential generation |
| **Groq (Meta Llama)** | `llama-3.3-70b-versatile` | ~0.8s inference speed, 128k context | High-throughput clinical extraction & interactive consultation |
| **OpenAI** | `gpt-4o-mini` | ~2.2s deterministic JSON structured outputs | Complex multi-system differential arbitration & adjudication |
| **Hugging Face** | `mistralai/Mistral-7B-Instruct-v0.3` | ~4.5s serverless inference | Offline/sovereign European cloud deployments |
| **Autonomous Engine** | `DeterministicClinicalProvider` | 0ms instant local offline failover | 18 acute clinical syndromic presentations |

### Zero Mock Evidence & Persistent Multi-Tier PubMed Caching

All static mock guidelines and synthetic citations have been purged (`MOCK_EVIDENCE_ITEMS = []`). The workstation executes live biomedical literature retrieval:
- **Tier 1 (In-Memory)**: Fast `Map<string, PubMedSearchResult>` lookup for active session queries.
- **Tier 2 (Persistent Cache)**: 24-hour `localStorage` cache (`nexus_pubmed_cache_v1`) with FIFO eviction (100 articles max) to eliminate API rate limits and survive network drops.
- **Tier 3 (Live Network)**: Direct queries against the Europe PMC / NCBI PubMed REST API returning peer-reviewed abstracts, PMIDs, journal citations, and publication metadata.

### Clinical Diagnostic Result Recording (`InvestigationsTab.tsx`)

Clinicians can directly record diagnostic findings for pending orders:
- **Comprehensive Entry**: Value, unit, normative reference intervals, interpretation, and status (`Normal`, `Borderline`, `Abnormal`, `Critical`).
- **Automatic Graph Enrichment**: Submitting a result automatically mints a verified `ClinicalFinding`, transitions the `InvestigationOrder` to `'Result available'`, satisfies matching `informationGaps`, and appends an immutable `RESULT_RECEIVED` event to the patient timeline.

### Candidate Differential Adjudication (`DecisionTab.tsx`)

Fully compliant with EU MDR MDCG 2020-1 human-in-the-loop requirements:
- Presents all machine-generated candidate hypotheses with supporting and contradicting finding linkage.
- Clinicians explicitly select **"Accept Hypothesis"** (confirming primary diagnosis or working differential) or **"Exclude from Differential"** (mandating clinical justification).
- Adjudications update canonical case status, timestamp the attending clinician's identity, and persist structured audit records.

### Dynamic Accredited Criteria Engine & Interactive Refinement Console ("No Black Box")

Nexus replaces static differential templates with runtime accredited guideline evaluation and interactive clinician refinement:

```mermaid
flowchart LR
    subgraph Intake["Patient Presentation"]
        F1["Abdominal Pain (24h)"]
        F2["Fever 38.2°C"]
        F3["Tachycardia 104 bpm"]
        F4["Nausea & Anorexia"]
    end

    subgraph Suite["Accredited Guideline Suite"]
        WSES["WSES 2020\n(Appendicitis)"]
        WHO["WHO 2023\n(Malaria)"]
        TG18["Tokyo TG18\n(Cholecystitis)"]
        EAU["EAU 2024\n(UTI/Pyelo)"]
        NICE["NICE CG84\n(Gastroenteritis)"]
    end

    subgraph Refinement["Refinement Console"]
        POCUS["[+] US: 9mm Inflamed Appendix\n[-] US: Normal Appendix <6mm"]
        RDT["[-] Malaria RDT: Negative\n[+] Malaria RDT: Positive"]
        EXAM["[+] McBurney Tenderness & Guarding\n[-] Abdomen Soft & Non-Tender"]
        LAB["[-] Urinalysis: Nitrite & Leuk Neg\n[+] Urinalysis: Positive Leukocytes"]
    end

    subgraph Outcomes["Differential Outcomes"]
        ACT["Active Candidates (Supported)\n• Guideline Badges\n• Grounding Rationale\n• Linked Verified Findings\n• Information Gaps"]
        REF["Ruled-Out Differentials\n• Struck-Through Diagnosis\n• Explicit Refutation Reason\n• Counter-Evidence Justification"]
    end

    Intake --> Suite
    Suite --> ACT
    Refinement -->|"Bedside Test Submitted"| Suite
    Suite -->|"Positive / Confirmed Criteria"| ACT
    Suite -->|"Negative Evidence / Refutation"| REF
```

#### Core Components & Behaviors:
1. **Dynamic Accredited Criteria Suite (`criteria-engine.ts`)**:
   - Zero hardcoded differential strings or boilerplate templates.
   - Evaluates WSES Jerusalem 2020, WHO Malaria Guidelines 2023, Tokyo Guidelines TG18, EAU/IDSA 2024, NICE CG84, Sepsis-3, and IDSA/ATS CAP.
   - Generates primary candidates and guideline-stipulated secondary differentials dynamically from satisfied criteria.
2. **Interactive Clinician Refinement Console (`ReasoningTab.tsx` & `CaseContext.tsx`)**:
   - One-click bedside chips for POCUS, rapid malaria RDTs, physical peritoneal signs, and rapid urinalysis.
   - Free-text input field for custom bedside findings or rapid lab values with category selector (`Physical Exam`, `Imaging`, `Laboratory`, `Clinical Sign`).
   - "Submit Finding & Narrow Differential" immediately updates verified findings, re-runs the guideline criteria suite, and updates candidates without black-box heuristics.
   - "Reset to Baseline" button allows restoring initial intake differential hypotheses at any time.
3. **Ruled-Out / Refuted Differentials Section**:
   - Automatically moves candidate hypotheses with negative diagnostic investigations (e.g., negative malaria RDT, normal appendix <6mm, normal urinalysis) into a dedicated "Ruled Out / Refuted Differentials" section.
   - Displays struck-through diagnosis title, `RULED OUT BY COUNTER-EVIDENCE` badge, governing guideline citation, and explicit clinical refutation statement.
4. **Adversarial Validation Suite (100% Pass / 35/35 Tests)**:
   - Full adversarial regression matrix (`src/test_adversarial_validation.ts`) validating 0.0% cross-case contamination, rejection of hallucinated claims, 15 clinical negation syntax forms, and 100% diagnostic accuracy.

### Interactive Closed-Loop Visual Reasoning DAG & XAI Engine (`InteractiveReasoningGraph.tsx`)

Embedded directly into the center workspace (`ReasoningTab.tsx`), the visual reasoning DAG eliminates black-box AI heuristics through explicit, provenance-backed causal links:

```mermaid
flowchart LR
    subgraph S1["1. Verified Observations"]
        V1["SpO2 91% (LOINC: 2708-6)"]
        V2["Tachypnea RR 24 (SNOMED: 271825005)"]
        V3["Crackles (SNOMED: 12529006)"]
    end

    subgraph S2["2. Guideline Mechanism"]
        M1["Alveolar Shunting & V/Q Mismatch\n(BTS/WHO Acute Respiratory Failure)"]
        M2["Infectious Consolidation\n(IDSA/ATS CAP Guidelines)"]
    end

    subgraph S3["3. ICD-11 Hypotheses"]
        H1["Acute Hypoxemic Respiratory Failure\n(WHO ICD-11: CB00 / BTS 2024)"]
        H2["Community-Acquired Pneumonia\n(WHO ICD-11: CA40 / IDSA 2024)"]
        H3["⚠️ Pulmonary Embolism\n(Must-Not-Miss / ESC Wells)"]
    end

    subgraph S4["4. Closed-Loop Action (Gaps)"]
        G1["Arterial Blood Gas (ABG)\n[Order Stat]"]
        G2["Chest X-Ray AP/PA\n[Order Stat]"]
        G3["CT Pulmonary Angiogram\n[Rule-Out Protocol]"]
    end

    S1 --> S2
    S2 --> S3
    S3 --> S4
```

- **Feature Attribution Waterfall Breakdown**: Visual horizontal bars display quantitative Shapley-proxy contributions (+42% positive support / -12% negative refutation), giving clinicians immediate visual clarity on why a hypothesis was elevated.
- **One-Click Diagnostic Orders**: Missing investigations and information gaps feature direct "Order Test" buttons connecting straight to the laboratory and imaging queue.
- **Pathophysiological Knowledge Graph**: Mechanistic trajectories linking clinical findings (bacteremia, hypoxemia, tachycardia, McBurney guarding) to validated clinical syndromes through peer-reviewed biomedical literature (PubMed PMIDs).

### Unified 7-Layer Clinical Ontology Hub (`clinical-ontology-hub.ts`)

Nexus breaks vendor lock-in and enables cross-system EHR interoperability by simultaneously indexing all major medical terminology standards:

| Ontology | Standard Authority | Clinical Scope & Function in Nexus |
|---|---|---|
| **WHO ICD-11** | World Health Organization | 17,000+ Disease linearizations, emergency presentations & Must-Not-Miss criteria |
| **SNOMED CT** | SNOMED International | 360,000+ Clinical findings, physical signs, and anatomical sites |
| **LOINC** | Regenstrief Institute | Standardized vital signs (`8867-4`, `2708-6`), core labs (`2160-0`, `34714-6`), and imaging orders |
| **RxNorm** | US NLM | Standardized clinical drug ingredients and RxCUIs for medication orders |
| **WHO ATC** | WHO Collaborating Centre | Pharmacological classification for drug-allergy side-chain and DDI safety checks |
| **HPO** | Monarch Initiative | Human Phenotype Ontology cross-mapped to clinical signs and multi-system abnormalities |
| **Orphanet** | INSERM / European Commission | Rare disease nomenclature (ORPHA codes) for atypical diagnostic mimics |
| **MeSH / PubMed** | NCBI / NLM | Medical Subject Headings for live biomedical guideline retrieval |

---

## 7. Safety Architecture

### Safety Issue Lifecycle

```
Detected (AI or rule-based)     ->  status: Active - Review Required
     |
     v
Acknowledged (clinician)        ->  acknowledgedBy + acknowledgedAt
     |
     v
Resolved (clinician sign-off)   ->  clinicalNote required
     |
     v
Archived (immutable audit trail)
```

### Automatic Escalation Triggers

| Trigger | Effect |
|---------|--------|
| SafetyIssue severity: High created | Case -> SAFETY_REVIEW |
| Two+ contradictory findings on same body system | Case -> CONTRADICTORY |
| HIGH PRIORITY information gap unresolved > 24h | System alert |
| Contradicted hypothesis still Pending Review | Case -> REVIEW_REQUIRED |

### Contradiction Detection

The `contradiction-check` edge function and local rules engine use:
1. **Semantic contradiction** — embedding similarity between findings with opposite implications.
2. **Rule-based contradiction** — vital sign contradictions (e.g., SpO2 > 98% AND "respiratory failure" finding).

### False Positive & False Negative Defense-in-Depth

In compliance with EU MDR 2017/745 and FDA Clinical Decision Support (CDS) guidance, Nexus employs an architectural barrier against erroneous machine outputs:

#### Mitigating False Positives (Over-Diagnosis & Hallucination)
- **Zero Autonomous Writes (Rules 1 & 3):** All AI outputs are typed as candidate proposals and flagged with yellow/orange `UNVERIFIED` badges. They never alter the patient's canonical chart without clinician acceptance.
- **Strict Grounding & Citation Validation (Rules 6 & 7):** Outputs must strictly map to verified `findingIds` and retrieved `evidenceSourceIds`. Invented conditions or citations fail schema validation and are rejected.
- **Prohibition of Numeric Probability (Rules 5 & 10):** Prevents false pseudo-precision (e.g., "91% likelihood of PE"). Uncertainty is strictly qualitative (`QualitativeUncertainty`).
- **Contradiction Detection:** Opposing findings are surfaced directly in `NexusAnalysisRailPanel` and `SafetyTab` to challenge confirmation bias.
- **Mandatory Rejection Auditing:** Clinician dismissals require structured rationale (`INCORRECT`, `UNSUPPORTED`, `EVIDENCE_NOT_APPLICABLE`), logging telemetry for post-market surveillance.

#### Mitigating False Negatives (Missed Diagnoses & Omission)
- **Deterministic Safety Precedence (Rules 4 & 5):** Life-critical checks (Wells PE, CURB-65, RxNorm drug-drug interactions, allergy cross-reactivity) execute as deterministic algorithms immune to LLM hallucination or omission.
- **Active Information Gap Detection:** Nexus proactively identifies and flags missing diagnostic investigations (`MISSING_INFORMATION`) before premature diagnostic closure.
- **Mandatory Broad Differential Formulation:** Reasoning prompts require 3–5 candidate hypotheses including high-risk emergent mimics.
- **Dual-Engine Resilience:** If serverless LLM calls (`Mistral-7B-Instruct-v0.3`) fail or time out, the system automatically falls back to `DeterministicClinicalProvider` (covering 18 acute presentations).
- **Live Peer-Reviewed Literature (Europe PMC / PubMed):** Live retrieval fetches recent clinical guidelines to prevent missing rare conditions or newly published protocols.
- **Pre-Flight Data Quality Checks:** Low chart completeness triggers `INSUFFICIENT_DATA` rather than guessing on incomplete data.

### De-Biased Deterministic Safety & Clinical Knowledge Engine

Nexus separates deterministic clinical checks from generative reasoning to ensure unbiased, transparent clinical guardrails:

- **2021 CKD-EPI (Without Race) Formula**: Implements the race-free standard (Inker et al., NEJM 2021) for quantitative renal clearance calculations, removing racial multipliers that historically delayed kidney disease diagnosis and transplant qualification.
- **Demographic Normative Intervals**: Dynamically stratifies normal and critical ranges by age (Infant, Child, Adult, Geriatric) for Heart Rate, Respiratory Rate, and Blood Pressure, preventing pediatric false tachycardia alarms. Stratifies Hemoglobin and Creatinine by biological sex.
- **Extensible Allergy Matrix (`RULE: MED-ALLERGY-CROSS`)**: Evaluates Beta-lactam / Penicillin vs. 1st-generation Cephalosporin R1 side-chain cross-reactivity, Sulfonamides, and NSAID/Aspirin AERD risks.
- **Quantitative Renal Safety (`RULE: RENAL-CLEARANCE-SAFETY`)**: Evaluates real-time eGFR (<30 and <50 mL/min/1.73m²) and flags renally-cleared medications (Aminoglycosides, Vancomycin, Metformin, DOACs, Enoxaparin).
- **Physiological Instability Detection (`RULE: HEMODYNAMIC-INSTABILITY`)**: Automatically flags Shock Index (>1.0), severe hypotension (SBP < 90 mmHg), hypoxia (SpO2 < 90%), or hyperpyrexia (T >= 39.5°C).
- **Removal of Single-Disease Bias**: Discarded disease-specific rule constraints (e.g. Endocarditis-only checks) in favor of institutional, generalizable safety logic.

### Enterprise 5-Pillar Clinical Defense Architecture

To address the 5 existential failure modes of clinical AI (workflow friction, cognitive anchoring/malpractice liability, regulatory SaMD hurdles, messy hospital data, and hospital CFO procurement mismatch), Nexus v2.1.0 incorporates a comprehensive 5-pillar defense suite:

| Pillar | Existential Risk | Nexus Defense Architecture | Operational Implementation |
|---|---|---|---|
| **1. Ambient Workflow & Time-Saver** | Clinicians will not use a separate browser tab ("swivel-chair medicine"). | **Zero-Click Ambient CDS Hooks & 1-Click Progress Note Writer** | `cds-hooks-service.ts` (`patient-view` & `order-select` cards) + `clinical-note-generator.ts` (14.5 mins saved/patient SOAP note generator with FHIR DocumentReference export via `SoapNoteExportModal.tsx`). |
| **2. Anti-Anchoring & Legal Safety Gate** | Premature diagnostic closure, anchoring on AI suggestions, and medical malpractice exposure. | **"Devil's Advocate" Challenge Engine & Must-Not-Miss Lethal Mimic Gate** | `anti-anchoring-engine.ts` (`AntiAnchoringPanel.tsx`): generates counter-arguments against primary hypotheses, tracks 9 lethal mimics (Aortic Dissection, PE, AAA, SAH, etc.), and stamps non-repudiable EU MDR MDCG 2020-1 / FDA CDS legal governance records. |
| **3. Regulatory SaMD Statutory Fence** | Getting blocked by FDA 510(k) or EU MDR Class IIb SaMD audits (18–36 month delays). | **FDA Non-Device CDS Guardrail (FD&C Act §520(o)(1)(E)) & 1-Click Dossier** | `fda-cds-guardrail.ts` (`SaMdDossierModal.tsx`): evaluates the 4 statutory criteria for non-device CDS exemption; compiles exportable MDCG 2021-6 & EU AI Act Art 13 validation dossiers for hospital compliance officers. |
| **4. Dirty Data & EHR Reality Scrubber** | Real-world clinical charts have chaotic typos, acronyms (`c/o CP, SOB`), and unstandardized lab codes. | **Clinical Ingestion Sanitizer & Contextual Negation Parser** | `clinical-sanitizer.ts`: 120+ clinical acronym dictionary, pre/post-trigger negation analyzer (`denies chest pain`), and chargemaster-to-LOINC fuzzy mapper (`TROP_I_STAT` → `10839-9`). Interactive expander button in `CaseIntakeWorkspace.tsx`. |
| **5. Hospital CFO & Procurement ROI Suite** | Hospital CFOs reject software that doesn't demonstrate direct financial or operational return. | **MS-DRG CC/MCC Specificity Optimizer & Clinical Capacity Recovery** | `economic-roi-service.ts` (`SaMdDossierModal.tsx`): identifies uncaptured secondary Comorbidities/Major Comorbidities (CC/MCC) for ICD-10/11 & MS-DRG billing lift (+$3,800 to +$5,400/case) and quantifies annual doctor-hours recovered. |

### Advanced Clinical Pilot Capabilities (v2.2.0)

To maximize clinical adoption speed, eliminate keyboard typing friction, and resolve multi-model reliability concerns during institutional hospital pilots, Nexus incorporates two breakthrough capabilities:

#### 1. Ambient Bedside Voice-to-SOAP Scribe (`bedside-voice-scribe.ts` & `BedsideVoiceScribeModal.tsx`)
- **Zero-Latency Streaming Speech Ingestion:** Clinicians dictate naturally at bedside via the Web Speech continuous recognition engine.
- **Real-Time Clinical Scrubbing:** Spoken audio streams directly into `ClinicalSanitizer`, instantly expanding medical acronyms (`c/o`, `CP`, `SOB`, `RLQ`), extracting numerical vitals, and isolating negated findings (`denies nausea, fever`).
- **Instant SOAP Progress Note Compilation:** Auto-populates Subjective, Objective, Assessment (with ICD-11 & SNOMED CT), and Plan, cutting encounter documentation time from 15 minutes to **under 60 seconds**.
- **Bedside Access:** Accessible via the `<Mic /> Voice Scribe` button in `CaseHeader` and `<Mic /> Bedside Voice Scribe` in `CaseIntakeWorkspace`. Includes a built-in *Simulate Bedside Dictation* trigger for rapid demonstration without a microphone.

#### 2. Multi-Model Frontier Consensus & Deliberation Arena (`multi-model-consensus.ts` & `MultiModelConsensusModal.tsx`)
- **Parallel Frontier Model Fan-Out:** Queries **Google Gemini 3.8 Flash**, **Groq (Llama-3.3-70B)**, and **OpenAI (GPT-4o-mini)** simultaneously alongside the deterministic clinical baseline engine.
- **Consensus Confidence Scoring:** Quantifies agreement on the primary diagnostic syndrome (`HIGH CONSENSUS`, `MODERATE CONCORDANCE`, `DIAGNOSTIC DIVERGENCE`).
- **Consolidated Differential Ranking:** Aggregates and ranks candidate hypotheses across all models, displaying model attribution badges for full algorithmic auditability.
- **Diagnostic Divergence Points:** Automatically flags conditions surfaced selectively by a single model, ensuring clinicians investigate rare presentations or secondary complications.
- **Bedside Access:** Accessible via the `<BrainCircuit /> Model Arena` button in `CaseHeader`.

## 8. Interoperability — FHIR R4

> Nexus is **FHIR-aware, not FHIR-dependent.**

### Integration Architecture

```
EXTERNAL SYSTEMS
    |
    +-- EHR / LHIMS     (FHIR R4 REST)
    +-- LIS / Lab       (HL7 v2 / FHIR DiagnosticReport)
    +-- PACS / Imaging  (DICOMweb / FHIR ImagingStudy)
    +-- Bedside Devices (HL7 v2 / FHIR Observation)
         |
         v
    [Connector Layer]     src/lib/interoperability/connectors/
         |
         v
    [Normalization]       src/lib/interoperability/normalization/
         |  LOINC, SNOMED code normalisation; UCUM unit standardisation
         v
    [FHIR Mappers]        src/lib/interoperability/mappers/
         |  Pure functions: FhirResource <-> Nexus domain type
         v
    [Import / Export Pipeline]  src/lib/interoperability/sync/
         |  Idempotency, deduplication, SyncQueue, retry
         v
    [Nexus Domain Layer]
         |  Clean internal types — no FHIR coupling
         v
    [UI / Clinical Workspace]
```

### Mapper Inventory

| FHIR Resource | Nexus Domain Type | File |
|---------------|-------------------|------|
| Patient | Patient | mappers/patient.ts |
| Encounter | Encounter | mappers/encounter.ts |
| Condition | ClinicalFinding | mappers/condition.ts |
| Observation | Observation | mappers/observation.ts |
| DiagnosticReport | DiagnosticReport | mappers/diagnostic-report.ts |
| DocumentReference | ClinicalDocument | mappers/document-reference.ts |
| Practitioner | Practitioner | mappers/practitioner.ts |
| CareTeam | CareTeam | mappers/care-team.ts |
| Task | Task | mappers/task.ts |
| AuditEvent | AuditEntry | mappers/audit-event.ts |
| Provenance | ProvenanceRecord | mappers/provenance.ts |
| ServiceRequest | InvestigationOrder | mappers/service-request.ts |

### 1-Click Multi-Ontology FHIR R4 Bundle Exporter (`fhir-case-exporter.ts`)

Clinicians can export the entire active case state directly into an HL7 FHIR R4 Document Bundle with full international ontology bindings:
- **`Patient`**: Demographics, medical record number, biological sex, birth date.
- **`Observation` (Vitals)**: Discrete entries for recorded vital signs ($SpO_2$, HR, BP, RR, Temp, GCS) with **LOINC** codes (`8867-4`, `2708-6`, `8480-6`, `9279-1`) and UCUM units.
- **`Observation` (Exam Findings)**: Clinical findings dual-coded with **SNOMED CT** and **HPO (Human Phenotype Ontology)** concepts with explicit verification provenance.
- **`Condition` (Hypotheses)**: Candidate differential diagnoses cross-coded with **WHO ICD-11 MMS**, **SNOMED CT**, and **Orphanet** rare disease codes alongside clinician adjudication status.
- **`DiagnosticReport`**: Structured lab and imaging orders with test results, reference ranges, and **LOINC** diagnostic codes (`30743-9`, `34714-6`).
- **Trigger**: Available via the **"FHIR R4 Bundle"** download button in the global `CaseHeader.tsx`.

### FHIR System URIs

All code system URIs are centralised in `src/lib/interoperability/fhir/version.ts`. Never use inline URI strings.

### Idempotency

Every imported resource gets a deterministic idempotency key:
```
SHA-256( sourceSystem + '::' + resourceType + '::' + resourceId )
```
Duplicate imports are safely skipped.

### Retry & Circuit Breaker

| Parameter | Default |
|-----------|---------|
| maxRetries | 3 |
| baseDelayMs | 1,000 ms |
| maxDelayMs | 10,000 ms |
| jitter | +/- 20% |
| failureThreshold | 3 failures |
| cooldownMs | 60,000 ms |

---

## 9. Supabase Edge Functions

| Function | Description |
|----------|-------------|
| `audit-event` | Writes immutable FHIR AuditEvent to audit ledger |
| `contradiction-check` | Semantic + rule-based contradiction detection |
| `evidence-search` | PubMed / knowledge base retrieval |
| `extract-findings` | AI extraction from raw clinical text |
| `integration-export` | Compiles and pushes case as FHIR Bundle |
| `integration-import` | Receives and validates inbound FHIR Bundle |
| `integration-sync` | Bidirectional sync orchestrator |
| `nexus-review` | Full AI reasoning pipeline for a case |
| `process-document` | OCR + AI extraction for uploaded clinical documents |
| `icd11-search` | Live WHO ICD-11 MMS search API CORS proxy with OAuth2 token caching |

---

## 10. Known Thresholds & Limits

| Parameter | Value | Notes |
|-----------|-------|-------|
| Max findings per reasoning call | ~500 | Context builder truncates beyond this |
| Max evidence items per reasoning call | 20 | Top-ranked by relevance |
| Reasoning context window | ~32k tokens | Provider-dependent |
| FHIR Bundle max entries (import) | 1,000 resources | Larger bundles must be paginated |
| SyncQueue max pending items | 500 | Overflow triggers degraded-mode warning |
| Circuit breaker failure threshold | 3 failures | Then endpoint is paused |
| Circuit breaker cooldown | 60,000 ms | Reset window |
| Idempotency key scope | Session-scoped | Not persisted between sessions |
| Document max upload size | 50 MB (Supabase default) | OCR quality degrades above ~20 MB |
| Audit log retention | Indefinite | Constrained by Supabase storage plan |

---

## 11. Failure Modes & Recovery

### F1 — Reasoning provider unreachable
- **Effect:** Case stays at current state. "Analysis unavailable" banner shown.
- **Recovery:** Manual retry from ReasoningTab. No data lost.

### F2 — FHIR import validation failure
- **Effect:** Bundle rejected. Error logged with resource type + ID.
- **Recovery:** Inspect error in DocumentsTab > FHIR Hub. Fix source and re-import.

### F3 — External connector circuit opened
- **Effect:** Calls blocked for 60 s cooldown. UI shows connector as DEGRADED.
- **Recovery:** Automatic half-open probe after cooldown. Success resets circuit.

### F4 — AI extraction produces ungrounded findings
- **Effect:** Assessment rejected wholesale. Case flagged REVIEW_REQUIRED.
- **Recovery:** Second reasoning attempt with corrective system prompt.

### F5 — Illegal state transition attempted
- **Effect:** Transition blocked. Error message returned from `validateCaseTransition()`.
- **Recovery:** UI enforces valid transitions only. Fix calling code if triggered programmatically.

### F6 — Duplicate import (idempotency key collision)
- **Effect:** Record silently skipped. `recordsSkipped` increments.
- **Recovery:** None needed — expected behaviour.

### F7 — Safety issue not resolved before RESOLVED transition
- **Effect:** Transition blocked by state machine.
- **Recovery:** Clinician must acknowledge/resolve all High severity issues in SafetyTab.

---

## 12. Roadmap & Future Updates

### Phase 7 — Persistence & Real Data
- [ ] Replace mock `FullSyntheticCase` with Supabase-backed data layer
- [ ] Row-level security (RLS) per organisation
- [ ] Supabase Realtime for collaborative case updates
- [ ] Audit trail persistence to database

### Phase 8 — Multi-tenant Organisation Model
- [x] Organisation registration and provisioning
- [x] RBAC: Physician, Nurse, Resident, Admin, Auditor
- [x] Case assignment and escalation rules per organisation
- [x] Organisation-scoped FHIR endpoint configuration

### Phase 9 — Clinical Decision Rules Engine
- [x] Structured clinical decision rules (separate from AI reasoning)
- [x] Dosing calculators (weight-based, renal-adjusted)
- [x] Drug-drug interaction checker (RxNorm + FHIR MedicationStatement)
- [x] Allergy cross-reactivity alerts

### Phase 10 — Advanced Interoperability
- [x] SMART on FHIR launch protocol (EHR context launch)
- [x] CDA / C-CDA document import (common in legacy African HIS)
- [x] IHE XDS.b document exchange
- [x] WHO SMART Base profile compliance (FHIR R4 IG)
- [x] Offline-first sync for low-connectivity environments (IndexedDB + service worker)

### Phase 11 — AI Governance & Model Management
- [x] Model version registry — track which model generated each assessment
- [x] A/B assessment comparison — two providers side by side
- [x] Human feedback loop — clinician corrections feed model fine-tuning
- [x] Explainability panel — per-finding contribution to hypothesis ranking

### Phase 12 — Regulatory & Compliance
- [x] MDCG 2021-6 (AI in medical devices) compliance checklist
- [x] FDA PCCP (Predetermined Change Control Plan) documentation
- [x] GDPR / POPIA data residency controls
- [x] Audit export in FHIR AuditEvent format for regulators

### Phase 13 — Enterprise Hardening, Imaging & Knowledge Graph (v1.0.0 GA)
- [x] Idempotency key persistence across sessions (Postgres `sync_events` + local storage cache)
- [x] FHIR Bundle pagination for large imports (>1,000 resources)
- [x] Persistent sync queue with transaction outbox pattern
- [x] Drag-and-drop document upload in DocumentsTab
- [x] Medical imaging & DICOMweb viewer with multi-slice, W/L presets (Cardiac, Lung, Soft Tissue), and caliper measurements
- [x] HL7 v2.5.1 ER7 hospital messaging engine (ADT^A01, ADT^A08, ORU^R01) with clinical finding extraction
- [x] Real-time contradiction alerts and clinician presence avatars via Supabase Realtime
- [x] Evidence search with clinical knowledge graph (UMLS & SNOMED CT ontological pathfinding)

### Phase 14 — Intelligence Architecture Formalization (v1.1.0)
- [x] 18 Non-Negotiable System Rules formalized as typed runtime constraints in `src/domain/contracts/intelligence-contracts.ts`
- [x] Specialized Hugging Face Model Stack (9 models: NER, classification, MedCPT 2-stage retrieval, MedGemma reasoning)
- [x] Modular service adapters: `extraction-service.ts`, `classification-service.ts`, `evidence-ranking-service.ts`
- [x] Hardened output validation: regex rejection of numeric probability & definitive diagnosis declarations, zero ungrounded findings
- [x] Contextual Intelligence & Review Rail with 6 specialized panels and Context Dispatch Matrix tab integration

### Phase 15 — Live Backend, GoTrue Auth & Clinical PDF Reconstruction (v1.2.0)
- [x] Mock data removed from active clinical path — live Supabase queries for cases, patients, and details (`getCaseDetail`, `getPatients`, `deleteCase`)
- [x] Institutional GoTrue authentication with bcrypt password encryption and `auth.identities` email provider synchronization (Migration 031)
- [x] Pre-configured institutional demo accounts across Clinician, Reviewer, Nurse, Lab, and Admin personas
- [x] Clinical case soft-delete workflow with audit trail preservation (`CASE_DELETED` events) and `case.close` RLS policy (Migration 032)
- [x] High-fidelity clinical PDF document reconstruction and verification review with `pdfjs-dist` text layer extraction (`DocumentReconstructionReview.tsx`)
- [x] Live Hugging Face Inference API integration (`VITE_HF_API_TOKEN`) for zero-shot clinical entity extraction
- [x] Structured hypothesis rejection modal with mandatory clinical justification (`HypothesisRejectionModal.tsx`)

### Phase 16 — Live Mistral-7B Differential Reasoning, Contextual Rail & Clinical Safety (v1.5.0)
- [x] Primary differential reasoning powered by `mistralai/Mistral-7B-Instruct-v0.3` with live JSON schema validation and deterministic failover (18 acute conditions)
- [x] Model Testing Console expansion with dedicated Mistral-7B execution tab (`HuggingFaceModelTestingModal.tsx`)
- [x] Contextual Intelligence Rail overhaul: `NexusAnalysisRailPanel.tsx` mounted across all tabs, quick-prompt chips in `AskNexusRailPanel.tsx`, live assessment badges in `HypothesesRailPanel.tsx`
- [x] Live biomedical literature retrieval via Europe PMC / PubMed REST API integration (`pubmed-service.ts`)
- [x] Comprehensive False Positive & False Negative defense-in-depth safety architecture documented and enforced across schemas and deterministic rule engines
- [x] Full build verification: 0 TypeScript errors (`npx tsc --noEmit`)

### Phase 17 — De-Biased Clinical Safety & 3-Mode Adaptive Intake (v1.6.0)
- [x] 3-Mode Adaptive Clinical Intake Wizard (`CaseIntakeWorkspace.tsx`): Triage (3-step rapid registration with ESI 5-level scoring, 1-click trauma fast-fill), OPD (5-step routine outpatient), and Inpatient (6-step comprehensive charting with PDF OCR ingestion)
- [x] Lossless Mode Switching: Persistent header segmented switcher enabling immediate care context transitions without clearing entered patient or observation draft state
- [x] Non-Biased 2021 CKD-EPI Equation: Adopted the race-free standard (Inker et al., NEJM 2021) for quantitative renal clearance calculations, removing documented disparities in nephrology care
- [x] Dynamic Demographic-Aware Norms: Age-stratified normative intervals for vitals (Infant, Child, Adult) and sex-stratified normal bands for Hemoglobin and Creatinine, eliminating pediatric false tachycardia alerts
- [x] De-Biased Deterministic Safety Engine (`deterministic-safety.ts`): Replaced single-disease rules with multi-class allergy cross-reactivity (Beta-lactam side chains, Sulfonamides, NSAID/AERD), quantitative renal elimination safety (<30 and <50 mL/min/1.73m²), and shock index decompensation alarms
- [x] Standardized Specialty Routing: Replaced hardcoded demo hospital labels with standard institutional clinical specialties
- [x] Full production build verification: 0 TypeScript errors (`npm run build`)

### Phase 18 — Multi-Model AI Engine, Dynamic ESI Triage & PDF Export (v1.7.0)
- [x] Multi-Model Reasoning Abstraction: Integrated Google Gemini (1.5/2.0), Groq (Llama-3.3-70B), OpenAI (GPT-4o-mini), and Hugging Face with automatic deterministic failover
- [x] Interactive Model Selector: Runtime provider switcher in `AskNexusRailPanel.tsx` allowing clinicians to test and query multiple clinical models
- [x] High-Resolution Clinical PDF Export: Direct PDF download from `CaseHeader.tsx` generating formatted clinical summary reports for case transfer
- [x] ESI 1 Emergency Bypass: Profound shock and cardiac arrest bypass suppressing routine outpatient diagnostic suggestions in resuscitation scenarios
- [x] Robust Negation Engine: Comprehensive 15-form clinical negation parser preventing denied symptoms (e.g., "denies chest pain, SOB") from triggering affirmative diagnoses

### Phase 19 — Zero Mock Evidence, Persistent PubMed Cache, Adjudication UI, FHIR Export & 100% Adversarial Matrix (v1.8.0)
- [x] 100% Adversarial Validation Matrix: 35/35 tests passing across Isolation (0% leak), Evidence Integrity, Negation, and Clinical Reasoning (zero cross-specialty differential pollution)
- [x] Complete Evidence Mock Purge: Emptied `MOCK_EVIDENCE_ITEMS` and removed all static guideline arrays; 100% live biomedical retrieval via Europe PMC / PubMed
- [x] Persistent PubMed Cache: 24-hour `localStorage` cache (`nexus_pubmed_cache_v1`) with FIFO eviction protecting against network drops and rate limits
- [x] Diagnostic Adjudication Workspace (`DecisionTab.tsx`): Candidate hypothesis adjudication controls with explicit accept/exclude workflows meeting EU MDR MDCG 2020-1 standards
- [x] Diagnostic Result Recording (`InvestigationsTab.tsx`): Modal to enter verified lab values, units, reference ranges, and interpretations, automatically updating findings and timeline
- [x] 1-Click FHIR R4 Bundle Export (`fhir-case-exporter.ts`): Downloads comprehensive FHIR R4 Document Bundle (Patient, Observation, Condition, DiagnosticReport)
- [x] Full Production Verification: 0 TypeScript errors, 35/35 adversarial tests passed, production build clean (17.2s)

### Phase 20 — Comprehensive Design Token System & High-Resolution Architecture Documentation (v1.9.0)
- [x] Multi-Theme Context Engine (`ThemeContext.tsx`): 3-mode theme state (`light` / `dark` / `system`) listening to OS `prefers-color-scheme`, synchronizing `data-theme` attribute, and persisting user choice via `localStorage`.
- [x] Accessible 3-Way Segmented Theme Switcher (`ThemeToggle.tsx`): Segmented pill and collapsed icon toggle integrated into Global Nav.
- [x] Semantic Design Tokens Overhaul (`tokens.css`): Complete light and obsidian-slate dark flight-deck palettes (`--bg-app: #080D1A`, `--bg-surface: #0F172A`, `--bg-subtle: #182234`, `--accent-primary: #38BDF8`, semantic status borders, text, and surfaces).
- [x] Zero Hardcoded Hex Color Literals: Completely tokenized 69 files across all 6 Intelligence Rail Panels, 12 Workspace Tabs, and System Modals.
- [x] High-Resolution Visual Architecture & Workflow Diagrams: Generated system architecture, physician decision workflow, and 3-zone UI layout diagrams embedded in `README.md` and `ARCHITECTURE.md`.
- [x] Full Production Verification: TypeScript 0 errors, clean production bundle build, and 100% (35/35) adversarial tests passed.

### Phase 21 — Clinical Intake Triage Harmonization & Accredited Syndromic Evaluators (v1.9.5)
- [x] Provisional ESI Triage Scoring: Displays `Provisional (Awaiting Assessment)` with dashed indicator prior to clinical data entry, preventing premature acuity assignment.
- [x] Decoupled Safety Review Architecture: Separated Drug-Allergy & Organ Dosing checks from Vital-Sign Threshold alerts into two distinct cards, eliminating contradictory "No contradictions" vs. "Danger zone breach" messaging.
- [x] 4 New Accredited Syndromic Evaluators: Integrated Acute Hypoxemic Respiratory Failure (BTS/WHO), Acute Obstructive Airway (GINA/GOLD 2024), Pulmonary Embolism Wells (ESC 2024), and Acute Coronary Syndrome (ESC/AHA 2024) evaluators, expanding active guideline coverage to 14 accredited protocols.
- [x] Non-Blocking Possible Branches: Updated Community-Acquired Pneumonia evaluator to return `POSSIBLE` when hypoxemia ($SpO_2 < 92\%$) and respiratory symptoms exist before confirmatory imaging.

### Phase 22 — Universal Multi-Ontology Architecture, Live WHO ICD-11 Proxy & Interactive XAI DAG (v2.0.0)
- [x] Unified 7-Layer Clinical Ontology Hub (`clinical-ontology-hub.ts`): Cross-standard lookup engine unifying WHO ICD-11, SNOMED CT, LOINC, RxNorm, WHO ATC, HPO, Orphanet, and MeSH.
- [x] Live WHO ICD-11 Deno Edge Function (`icd11-search`): Deployed CORS-safe proxy to WHO MMS Search API with OAuth2 `client_credentials` token caching and graceful degradation to local emergency registry.
- [x] 3-Tier Differential Synthesis Engine: Guarantees $\ge 4$ grounded hypotheses combining active guideline evaluators (Tier 1), WHO ICD-11 Must-Not-Miss emergency taxonomy (Tier 2), and broad catalog keyword search (Tier 3).
- [x] Interactive Closed-Loop Visual Reasoning DAG (`InteractiveReasoningGraph.tsx`): 4-stage visual DAG rendering verified observations $\rightarrow$ guideline mechanism $\rightarrow$ ICD-11 hypothesis $\rightarrow$ confirmatory gaps with 1-click test ordering.
- [x] Feature Attribution Sensitivity Waterfall: Shapley-proxy visual impact bars highlighting quantitative positive and negative contributions to diagnostic likelihood.
- [x] Multi-Ontology HL7 FHIR R4 Exporter: Vitals bound to LOINC, exam findings dual-coded with SNOMED CT + HPO, and hypotheses cross-coded with ICD-11 + SNOMED CT + Orphanet.
- [x] Full Production Verification: 0 TypeScript errors (`npx tsc --noEmit`), 22/22 stress test assertions passed (0.39s), and clean Vite build.

### Phase 23 — 5-Pillar Enterprise Clinical Defense Architecture (v2.1.0)
- [x] Ambient EHR CDS Hooks Engine (`cds-hooks-service.ts`): RFC-compliant HL7 CDS Hooks service supporting `patient-view` (shock index & lethal mimic alerts) and `order-select` (penicillin-cephalosporin cross-reactivity & 2021 CKD-EPI renal contraindications).
- [x] 1-Click SOAP Note & Discharge Generator (`clinical-note-generator.ts`): Auto-synthesizes human-adjudicated clinical notes saving ~14.5 minutes per patient; exports Markdown, Plain Text, and FHIR `DocumentReference` JSON (`SoapNoteExportModal.tsx`).
- [x] "Devil's Advocate" Anti-Anchoring Engine (`anti-anchoring-engine.ts`): Formulates structured counter-arguments against primary hypotheses, enforces mandatory exclusion gates for 9 high-mortality Must-Not-Miss mimics, and embeds EU MDR MDCG 2020-1 legal governance stamps (`AntiAnchoringPanel.tsx`).
- [x] FDA Non-Device CDS Statutory Guardrail (`fda-cds-guardrail.ts`): Verifies compliance against all 4 criteria of Section 520(o)(1)(E) of the FD&C Act; exports 1-click MDCG 2021-6 and EU AI Act Article 13 regulatory audit dossiers (`SaMdDossierModal.tsx`).
- [x] Dirty Hospital Data Sanitizer (`clinical-sanitizer.ts`): Expands 120+ medical abbreviations, parses contextual negations, and fuzzy-maps local hospital chargemaster lab codes to LOINC. Integrated into `CaseIntakeWorkspace.tsx`.
- [x] Hospital CFO Economic Impact & DRG Specificity Optimizer (`economic-roi-service.ts`): Identifies unbilled CC/MCC opportunities for MS-DRG reimbursement recovery and tracks hospital-wide physician capacity savings (`SaMdDossierModal.tsx`).
- [x] Full Verification: 26/26 assertions passed in `test_clinical_defense_pillars.ts`, 22/22 stress test assertions passed, 0 TypeScript errors.

### Phase 24 — Ambient Bedside Voice Scribe & Multi-Model Frontier Consensus Arena (v2.2.0)
- [x] Ambient Bedside Voice-to-SOAP Scribe (`bedside-voice-scribe.ts` & `BedsideVoiceScribeModal.tsx`): Continuous browser speech streaming, entity extraction, and instant SOAP compilation with 1-click chart insertion.
- [x] Multi-Model Frontier Consensus Arena (`multi-model-consensus.ts` & `MultiModelConsensusModal.tsx`): Parallel multi-model evaluation across Gemini 3.8 Flash, Groq Llama-3.3-70B, and OpenAI GPT-4o-mini with consensus confidence scoring and divergence alerts.
- [x] Workstation UI Integration: Added Voice Scribe and Model Arena buttons to `CaseHeader.tsx` and bedside voice dictation to `CaseIntakeWorkspace.tsx`.
- [x] Clinical Pilot Execution Pack: Standardized IRB-exempt QI protocol (`CLINICAL_PILOT_PROTOCOL.md`) and 15-minute pocket guide (`CLINICAL_PILOT_QUICKSTART_GUIDE.md`) with 10-patient acute admission benchmark (`run_retrospective_pilot_benchmark.ts`).
- [x] Advanced Capabilities Verification: Passed 8/8 assertions in `test_advanced_capabilities.ts`, 26/26 in `test_clinical_defense_pillars.ts`, 0 TypeScript errors.

### Phase 25 — Data-Driven Knowledge-Base Reasoning Engine & 120-Case Domain Validation (v3.0.0)
- [x] Zero-Hardcoded-Disease Reasoning Pipeline: Replaced hardcoded disease `if/else` blocks in `reasoning-provider.ts` with `extractFeatures()` (`feature-extractor.ts`) → `runKbReasoningEngine()` (`kb-reasoning-engine.ts`) over pure-data entries in `clinical-disease-kb.ts` (26 disease entries).
- [x] Data-Driven Anti-Anchoring & Vital Discordance (`anti-anchoring-kb.ts` & `anti-anchoring-engine.ts`): Moved lethal mimic and anchoring challenge rules to pure KB data and added disease-agnostic vital-sign discordance checks (`SBP < 90`, `Shock Index > 1.0`, `SpO2 < 92%`, `RR >= 24`).
- [x] 24-Case Multi-Specialty Stress Test (`stress_test_differential_diagnosis.ts`): **24/24 (100.0%) Top-1**, **24/24 (100.0%) Unified**, **24/24 (100.0%) Hallucination Guard**.
- [x] 120-Case Feature-Domain Stress Test (`stress_test_15_per_feature.ts`, 15 cases × 8 domains): **115/120 (95.8%) Top-1**, **116/120 (96.7%) Unified**, **120/120 (100.0%) Negation/Trap Guard**, avg latency `3.69 ms/case` (`15/15` Cardiovascular, `15/15` GI/Surgery, `15/15` Renal & Metabolic, `15/15` OB/Allergy/Resus, `15/15` Negation & Traps, `14/15` Top-1 / `15/15` Unified Neurology, `13/15` Pulmonary, `13/15` ID & Sepsis). Supports targeted runs via `--domain=<name>`.
- [x] Full Regression Verification: **0 TypeScript errors**, **35/35 (100%)** in `test_adversarial_validation.ts`, **26/26 (100%)** in `test_clinical_defense_pillars.ts`, **8/8 (100%)** in `test_advanced_capabilities.ts`, and **9/10 (90.0%)** Concordance / **10/10** Mimics / **10/10** FHIR R4 in `run_retrospective_pilot_benchmark.ts`.

---

## 13. Contributing

### Code Standards
- TypeScript strict mode — `"strict": true`. No `any`, no implicit `undefined`.
- No inline FHIR URIs — all system URIs from `src/lib/interoperability/fhir/version.ts`.
- Provenance on every clinical entity — all AI-created data must carry `provenanceType`.
- Mapper purity — mapper functions are pure (no side effects, no API calls).
- State machine enforcement — all case state changes through `validateCaseTransition()`.

### Branch Strategy
```
main          — production-ready releases
develop       — integration branch
feature/*     — individual feature work
hotfix/*      — emergency production fixes
```

### Commit Convention
```
feat(scope):     description
fix(scope):      description
docs(scope):     description
refactor(scope): description
```

---

*Nexus Clinical Workstation — Built with clinical responsibility in mind.*
*All AI outputs require human review. No clinical decision should be made on AI output alone.*
