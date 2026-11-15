# CLINICAL PILOT PROTOCOL: NEXUS CLINICAL WORKSTATION
## Prospective Observational Quality Improvement & Decision Support Evaluation

> **Protocol Version:** 1.0 (Enterprise Pilot Release)  
> **Target Workstation:** Nexus Clinical Workstation v2.1.0  
> **Study Design:** Prospective, Observational, Non-Interventional "Shadow / Advisory" Cohort  
> **Regulatory Classification:** FDA Non-Device Clinical Decision Support (FD&C Act §520(o)(1)(E)) & EU MDR MDCG 2020-1 Advisory Human-in-the-Loop Software  
> **Institutional Status:** Quality Improvement (QI) / IRB-Exempt Clinical Evaluation  

---

## 1. Executive Summary & Clinical Rationale

Physician documentation burden and cognitive fatigue in acute hospital settings (Emergency Departments and Acute Medical Wards) contribute directly to clinical burnout and diagnostic error. Diagnostic delay or premature diagnostic closure ("cognitive anchoring") in acute presentations—such as atypical acute coronary syndrome, pulmonary embolism, aortic dissection, or sepsis—carries high patient morbidity.

**Nexus Clinical Workstation** is an accredited guideline-directed clinical decision support and documentation accelerator. It does **not** provide autonomous diagnostic decrees or closed-loop actuation. It operates strictly as an advisory assistant to licensed clinicians, providing:
1. **Clinical Shorthand & Negation Sanitization** at chart intake.
2. **Accredited Clinical Practice Guideline Evaluation** (Wells PE, CURB-65, Modified Duke, Sepsis-3, 2021 CKD-EPI).
3. **Anti-Anchoring Safeguards & "Devil's Advocate" Challenges** to prevent premature diagnostic closure.
4. **Mandatory Must-Not-Miss Lethal Mimic Exclusion Gates** prior to patient disposition.
5. **1-Click Clinical Progress Note (SOAP) Synthesis** reducing manual charting time by ~14.5 minutes per patient encounter.

---

## 2. Study Objectives & Endpoints

### 2.1 Primary Endpoints
1. **Clinical Documentation Time Reduction:** Quantitative measurement of clinician minutes saved per intake and progress note synthesis compared to baseline EHR keyboard charting (Target: $\ge 10$ minutes saved per encounter).
2. **Diagnostic Concordance Rate:** Percentage of clinical encounters where the final attending physician discharge diagnosis is identified within Nexus's prioritized top-3 candidate differential (Target: $\ge 92\%$).
3. **Safety Interception Rate:** Number of unaddressed lethal mimics (e.g., Aortic Dissection, PE, SAH) or contraindicated medication orders (e.g., beta-lactam cross-reactivity, renal failure dosing) intercepted and flagged before patient disposition.

### 2.2 Secondary Endpoints
1. **Clinician Usability & Satisfaction:** Evaluated via the System Usability Scale (SUS) at the conclusion of Week 2 and Week 4 of the pilot.
2. **Explainability Transparency Compliance:** Percentage of AI candidate proposals carrying traceable finding IDs, PubMed PMIDs, or accredited guideline citations (Target: $100\%$).
3. **Alert Fatigue & Override Rate:** Frequency and appropriateness of clinician overrides of deterministic safety warnings.

---

## 3. Patient Population & Eligibility

### 3.1 Inclusion Criteria
- Adult patients ($\ge 18$ years of age) admitted through the Emergency Department or presenting for acute general medical intake.
- Presentations falling under common acute syndromic categories:
  - Acute Chest Discomfort & Palpitations
  - Acute Dyspnea & Respiratory Distress
  - Acute Abdominal, Flank, or Pelvic Pain
  - Acute Febrile Illness & Sepsis Screening
  - Acute Neurological Deficits & Headache

### 3.2 Exclusion Criteria
- Active cardiac arrest or un-resuscitated profound hemodynamic collapse (ESI Level 1 resuscitation protocols take immediate clinical precedence; software documentation is deferred).
- Pure trauma / major burn surgical admissions requiring dedicated trauma flowcharts.

---

## 4. Study Methodology: "Shadow / Advisory" Pilot Workflow

To guarantee zero interference with standard of care, the pilot operates under a **parallel observational design**:

```
[Patient Arrival & Triage]
            │
            ├──────────────────────────────────────────┐
            ▼                                          ▼
   [Standard Hospital Care]                    [Nexus Advisory Pilot]
   • Primary EHR Documentation (Epic/Cerner)    • Clinical note sanitized via Shorthand Expander
   • Standard lab & imaging orders              • Guidelines & XAI DAG evaluated in parallel
   • Attending clinical decision-making         • Anti-Anchoring "Devil's Advocate" reviewed
            │                                   • 1-Click SOAP Note auto-synthesized
            │                                          │
            ▼                                          ▼
   [Clinical Comparison] <─────────────────────────────┘
   • Was Nexus's differential concordant?
   • Did Nexus flag any missed mimic or drug safety alert?
   • Did the clinician save charting time copying the SOAP note?
```

### Strict Human-in-the-Loop Guarantees
- **No Autonomous Writes:** Nexus is prohibited from directly modifying the hospital's official medical record or signing orders.
- **Clinician Signature Required:** Any SOAP note or FHIR DocumentReference exported must be affirmatively reviewed, edited if necessary, and authenticated by the attending physician.
- **Non-Numeric Uncertainty:** Nexus never displays numeric probabilities (e.g., "87% risk of PE"); all uncertainty is communicated qualitatively (`High`, `Moderate`, `Low`) based on data completeness.

---

## 5. Regulatory & Ethical Compliance

### 5.1 FDA Non-Device CDS Exemption
Nexus is architected to comply with Section 520(o)(1)(E) of the FD&C Act (FDA Clinical Decision Support Guidance, September 2022):
1. Does not acquire or process raw medical images or diagnostic waveforms.
2. Displays and analyzes standardized clinical and laboratory data.
3. Intended solely to provide recommendations to licensed healthcare professionals.
4. Provides full, independent reviewability of all intermediate reasoning steps via the **Interactive Reasoning Directed Acyclic Graph (DAG)** and PubMed citations.

### 5.2 EU MDR 2017/745 & MDCG 2020-1 Compliance
Classified under MDR Annex VIII Rule 11 as advisory decision support. Human oversight is enforced at every state transition; case disposition cannot occur without clinician confirmation.

### 5.3 Patient Privacy & Data Governance (HIPAA / GDPR / POPIA)
- All pilot cases use synthetic identifiers or local hospital MRNs hashed with SHA-256.
- Ingestion Sanitizer strips direct patient identifiers prior to AI guideline ranking.
- No protected health information (PHI) is retained for public model training.

---

## 6. Pilot Governance Committee & Sign-Off

| Role | Name | Title | Institution | Date |
|---|---|---|---|---|
| **Principal Clinical Investigator** | Dr. [Name], MD | Chief / Attending Physician | [Hospital / Health System] | ___/___/2026 |
| **Chief Medical Information Officer** | Dr. [Name], MD | CMIO | [Hospital / Health System] | ___/___/2026 |
| **Clinical Informatics Lead** | [Name], MS | Lead Informatics Architect | Nexus Health Technologies | ___/___/2026 |

---
*Protocol approved for execution under Institutional Quality Improvement (QI) Charter.*
