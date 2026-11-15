# NEXUS CLINICAL WORKSTATION: CLINICIAN POCKET QUICKSTART GUIDE
## 15-Minute Onboarding for Pilot Attending Physicians & Residents

> **Role of Nexus:** Advisory decision support and charting accelerator.  
> **Golden Rule:** Nexus proposes; you decide. No output enters the official chart without your clinical review.

---

### The 3 Core Pilot Workflows

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ WORKFLOW 1: 30-Second Chart Intake & Shorthand Expansion                               │
│ Paste your messy triage or resident note -> Click "Expand Clinical Shorthand".        │
│ Nexus normalizes 120+ medical acronyms (`CP`, `SOB`, `c/o`, `NAD`) and separates        │
│ affirmed findings from denied symptoms (`denies fever, N/V`).                          │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ WORKFLOW 2: Anti-Anchoring Review & The "Devil's Advocate"                             │
│ Open the "Reasoning" tab:                                                              │
│ • Review the 4-stage Visual Reasoning DAG linking findings to PubMed citations.        │
│ • Review the "Devil's Advocate" box: "Why could this NOT be [Primary Diagnosis]?"      │
│ • Check the "Must-Not-Miss" lethal mimics (Aortic Dissection, PE, SAH, etc.).          │
│ • Click "Order Test" directly to place any missing exclusion investigations.           │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ WORKFLOW 3: 1-Click SOAP Progress Note & Discharge Synthesis                           │
│ In the header, click "SOAP Note":                                                      │
│ • Nexus auto-compiles Subjective, Objective, Assessment (with ICD-11), and Plan.       │
│ • Click "Copy Text" to paste directly into Epic/Cerner/Meditech, or "Download .MD".     │
│ • Eliminates 12–15 minutes of manual keyboard typing per patient encounter.           │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### Key Workstation Navigation

| Button / Icon | Location | Clinical Purpose |
|---|---|---|
| **`Expand Clinical Shorthand`** | Case Intake Workspace (HPI) | Clean, expand, and structure raw text notes. |
| **`Interactive DAG`** | Reasoning Tab | Visual causality: Findings $\rightarrow$ Mechanisms $\rightarrow$ Differentials $\rightarrow$ Orders. |
| **`Anti-Anchoring Panel`** | Reasoning Tab | Highlights discordant signs and tracks lethal mimics. |
| **`SOAP Note`** | Case Header Toolbar | Auto-synthesizes full progress note ready for hospital EHR. |
| **`SaMD & ROI`** | Case Header Toolbar | View FDA non-device status, MDCG 2021-6 audit, and DRG billing lift. |
| **`FHIR R4 Bundle`** | Case Header Toolbar | Exports complete cryptographically sealed FHIR R4 JSON document. |

---

### Frequently Asked Questions (FAQ)

**Q: Can Nexus order a test or prescribe a medication on its own?**  
*A:* **Never.** Nexus is strictly an advisory non-device tool under FDA §520(o)(1)(E) and EU MDR MDCG 2020-1. All orders must be reviewed and signed by you.

**Q: What if Nexus suggests a diagnosis I disagree with?**  
*A:* Go to the **Decision** tab, click **"Exclude from Differential"**, and select your clinical rationale (`INCORRECT`, `UNSUPPORTED`, `EVIDENCE_NOT_APPLICABLE`). Your exclusion is logged for pilot concordance metrics.

**Q: How does Nexus handle patient privacy?**  
*A:* Nexus operates with synthetic or SHA-256 hashed identifiers. No Protected Health Information (PHI) is ever used for public AI model training.

---
*Support & Feedback: Contact your designated Clinical Informatics Lead or click "Flag Issue" in the workstation.*
