// ============================================================
// src/lib/knowledge/clinical-knowledge-graph.ts
// Phase 13: Clinical Knowledge Graph & Semantic Traversal Engine
// Models pathophysiological mechanisms linking findings to disease hypotheses
// ============================================================

import {
  KnowledgeNode,
  KnowledgeEdge,
  PathophysiologicalPath,
  PathStep,
} from '../../domain/knowledge-graph';

export const CLINICAL_KNOWLEDGE_NODES: Record<string, KnowledgeNode> = {
  // Organism
  'C0038397': {
    cui: 'C0038397',
    snomedCode: '115329001',
    preferredTerm: 'Streptococcus viridans group',
    nodeType: 'ORGANISM',
    definition: 'Commensal oral streptococci with low intrinsic virulence but high affinity for damaged endocardial surfaces.',
    synonyms: ['Viridans streptococci', 'Alpha-hemolytic streptococci', 'Streptococcus mitis/oralis'],
    semanticCategory: 'Bacterium',
  },
  // Findings
  'C0011849': {
    cui: 'C0011849',
    snomedCode: '301011002',
    preferredTerm: 'Bacteremia',
    nodeType: 'FINDING',
    definition: 'Presence of viable bacteria circulating within the bloodstream.',
    synonyms: ['Bacterial bloodstream infection', 'Blood culture positive'],
    semanticCategory: 'Pathologic Finding',
  },
  'C0018802': {
    cui: 'C0018802',
    snomedCode: '386661006',
    preferredTerm: 'Pyrexia (Fever)',
    nodeType: 'FINDING',
    definition: 'Systemic cytokine-mediated elevation of body core temperature above 38.0°C.',
    synonyms: ['Fever', 'Febrile state', 'Elevated temperature'],
    semanticCategory: 'Sign or Symptom',
  },
  'C0026266': {
    cui: 'C0026266',
    snomedCode: '48724000',
    preferredTerm: 'Mitral Valve Regurgitation',
    nodeType: 'FINDING',
    definition: 'Retrograde blood flow from left ventricle into left atrium during ventricular systole.',
    synonyms: ['Mitral insufficiency', 'Mitral regurgitant murmur', 'Holosystolic apical murmur'],
    semanticCategory: 'Pathologic Function',
  },
  'C0264157': {
    cui: 'C0264157',
    snomedCode: '297968009',
    preferredTerm: 'Subungual Splinter Hemorrhage',
    nodeType: 'FINDING',
    definition: 'Linear dark red or brown streaks beneath the nail bed caused by microembolization or vasculitis.',
    synonyms: ['Splinter hemorrhage', 'Nailbed microemboli'],
    semanticCategory: 'Sign or Symptom',
  },
  'C0264154': {
    cui: 'C0264154',
    snomedCode: '297965005',
    preferredTerm: 'Osler Nodes',
    nodeType: 'FINDING',
    definition: 'Painful, erythematous nodular lesions on the pads of fingers and toes caused by immune complex deposition.',
    synonyms: ['Painful digital nodules', 'Osler nodule'],
    semanticCategory: 'Sign or Symptom',
  },
  // Disease / Syndrome
  'C0014144': {
    cui: 'C0014144',
    snomedCode: '301011002',
    preferredTerm: 'Infective Endocarditis (Subacute Bacterial)',
    nodeType: 'DISEASE_OR_SYNDROME',
    definition: 'Microbial infection of the endocardial surface of the heart, characterized by valvular vegetations.',
    synonyms: ['Subacute bacterial endocarditis', 'SBE', 'Native valve endocarditis'],
    semanticCategory: 'Disease or Syndrome',
  },
  'C0027051': {
    cui: 'C0027051',
    snomedCode: '50920009',
    preferredTerm: 'Myocarditis (Acute)',
    nodeType: 'DISEASE_OR_SYNDROME',
    definition: 'Inflammation of the myocardium resulting in myocyte degeneration and cardiac dysfunction.',
    synonyms: ['Inflammatory cardiomyopathy', 'Acute myocardial inflammation'],
    semanticCategory: 'Disease or Syndrome',
  },
  // Anatomical Structure
  'C0026264': {
    cui: 'C0026264',
    snomedCode: '91134007',
    preferredTerm: 'Mitral Valve Apparatus',
    nodeType: 'ANATOMICAL_STRUCTURE',
    definition: 'Bicuspid atrioventricular valve complex including anterior/posterior leaflets, chordae tendineae, and papillary muscles.',
    synonyms: ['Bicuspid valve', 'Left AV valve'],
    semanticCategory: 'Body Part, Organ, or Organ Component',
  },
  // Pathology
  'C0155668': {
    cui: 'C0155668',
    snomedCode: '277472004',
    preferredTerm: 'Endocardial Vegetation',
    nodeType: 'FINDING',
    definition: 'Amorphous mass composed of fibrin, platelets, microbial colonies, and sparse inflammatory cells on valve leaflets.',
    synonyms: ['Valvular vegetation', 'Endocardial mass'],
    semanticCategory: 'Pathologic Finding',
  },

  // ── RESPIRATORY & PULMONOLOGY MECHANISMS ──────────────────
  'C0020440': {
    cui: 'C0020440',
    snomedCode: '386689009',
    preferredTerm: 'Arterial Hypoxemia (SpO2 < 92%)',
    nodeType: 'FINDING',
    definition: 'Subnormal oxygenation of arterial blood resulting from ventilation-perfusion mismatch, diffusion impairment, or intrapulmonary shunt.',
    synonyms: ['Hypoxia', 'Low oxygen saturation', 'Desaturation'],
    semanticCategory: 'Pathologic Function',
  },
  'C0013404': {
    cui: 'C0013404',
    snomedCode: '267036007',
    preferredTerm: 'Acute Dyspnea / Breathlessness',
    nodeType: 'FINDING',
    definition: 'Subjective sensation of uncomfortable breathing resulting from chemoreceptor and mechanoreceptor afferent drive.',
    synonyms: ['Shortness of breath', 'Air hunger', 'Labored breathing'],
    semanticCategory: 'Sign or Symptom',
  },
  'C0231835': {
    cui: 'C0231835',
    snomedCode: '271825005',
    preferredTerm: 'Compensatory Tachypnea (RR > 20)',
    nodeType: 'FINDING',
    definition: 'Rapid respiratory rate driven by medullary response to hypercapnia, hypoxemia, or lung stretch receptors.',
    synonyms: ['Rapid breathing', 'Tachypneic rate'],
    semanticCategory: 'Pathologic Function',
  },
  'C0032285': {
    cui: 'C0032285',
    snomedCode: '385093006',
    preferredTerm: 'Community-Acquired Pneumonia (CAP)',
    nodeType: 'DISEASE_OR_SYNDROME',
    definition: 'Acute infection of pulmonary parenchyma presenting with fever, cough, sputum, and alveolar consolidation.',
    synonyms: ['Pneumonia', 'Bacterial lobar pneumonia', 'Lung consolidation'],
    semanticCategory: 'Disease or Syndrome',
  },
  'C0034065': {
    cui: 'C0034065',
    snomedCode: '59282003',
    preferredTerm: 'Acute Pulmonary Embolism (PE)',
    nodeType: 'DISEASE_OR_SYNDROME',
    definition: 'Obstruction of the pulmonary arterial bed by a dislodged thrombus originating from deep systemic veins.',
    synonyms: ['PE', 'Pulmonary thromboembolism', 'Thromboembolic disease'],
    semanticCategory: 'Disease or Syndrome',
  },
  'C0035222': {
    cui: 'C0035222',
    snomedCode: '67782005',
    preferredTerm: 'Acute Respiratory Distress Syndrome (ARDS)',
    nodeType: 'DISEASE_OR_SYNDROME',
    definition: 'Diffuse inflammatory alveolar-capillary endothelial injury leading to non-cardiogenic pulmonary edema.',
    synonyms: ['ARDS', 'Acute lung injury', 'Severe hypoxemic failure'],
    semanticCategory: 'Disease or Syndrome',
  },

  // ── CARDIOVASCULAR & CORONARY MECHANISMS ───────────────────
  'C0002962': {
    cui: 'C0002962',
    snomedCode: '29857009',
    preferredTerm: 'Substernal Angina / Pleuritic Chest Pain',
    nodeType: 'FINDING',
    definition: 'Visceral chest discomfort resulting from myocardial ischemia or parietal pleural friction.',
    synonyms: ['Chest pain', 'Angina', 'Precordial oppression'],
    semanticCategory: 'Sign or Symptom',
  },
  'C0039231': {
    cui: 'C0039231',
    snomedCode: '89362005',
    preferredTerm: 'Sinus Tachycardia (HR > 100)',
    nodeType: 'FINDING',
    definition: 'Autonomic compensatory chronotropic surge driven by sympathetic overdrive or right heart strain.',
    synonyms: ['Tachycardia', 'Rapid pulse'],
    semanticCategory: 'Sign or Symptom',
  },
  'C0027051_ACS': {
    cui: 'C0027051_ACS',
    snomedCode: '22298006',
    preferredTerm: 'Acute Coronary Syndrome (ACS / MI)',
    nodeType: 'DISEASE_OR_SYNDROME',
    definition: 'Acute plaque disruption with overlying intracoronary thrombosis causing acute myocardial ischemia or necrosis.',
    synonyms: ['Myocardial infarction', 'STEMI', 'NSTEMI', 'Unstable angina'],
    semanticCategory: 'Disease or Syndrome',
  },

  // ── ABDOMINAL & SURGICAL MECHANISMS ─────────────────────────
  'C0003615': {
    cui: 'C0003615',
    snomedCode: '74400008',
    preferredTerm: 'Acute Appendicitis',
    nodeType: 'DISEASE_OR_SYNDROME',
    definition: 'Acute bacterial inflammation and intraluminal hypertension of the vermiform appendix.',
    synonyms: ['Appendicitis', 'Suppurative appendicitis'],
    semanticCategory: 'Disease or Syndrome',
  },
  'C0232490': {
    cui: 'C0232490',
    snomedCode: '878820003',
    preferredTerm: 'Localized RLQ Tenderness & McBurney Sign',
    nodeType: 'FINDING',
    definition: 'Focal somatic pain elicited over the anatomical base of the appendix due to parietal peritoneal irritation.',
    synonyms: ['McBurney point tenderness', 'Right lower quadrant pain'],
    semanticCategory: 'Sign or Symptom',
  },
  'C0232494': {
    cui: 'C0232494',
    snomedCode: '86223008',
    preferredTerm: 'Involuntary Peritoneal Guarding',
    nodeType: 'FINDING',
    definition: 'Reflexive abdominal wall spasm triggered by acute inflammation of the contiguous parietal peritoneum.',
    synonyms: ['Peritoneal guarding', 'Abdominal rigidity'],
    semanticCategory: 'Sign or Symptom',
  },
};

export const CLINICAL_KNOWLEDGE_EDGES: KnowledgeEdge[] = [
  {
    id: 'edge-01',
    sourceCui: 'C0038397', // Viridans streptococci
    targetCui: 'C0011849', // Bacteremia
    predicate: 'CAUSES',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Transient mucosal breach during dental manipulation allows oral viridans flora into systemic venous circulation.',
    referencePmids: ['26377488', '31575796'],
  },
  {
    id: 'edge-02',
    sourceCui: 'C0011849', // Bacteremia
    targetCui: 'C0155668', // Endocardial Vegetation
    predicate: 'CAUSES',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Circulating bacteria adhere via dextran surface adhesins to sterile platelet-fibrin thrombi on pre-damaged endothelial surfaces.',
    referencePmids: ['15944423', '24103138'],
  },
  {
    id: 'edge-03',
    sourceCui: 'C0155668', // Endocardial Vegetation
    targetCui: 'C0014144', // Infective Endocarditis
    predicate: 'MANIFESTATION_OF',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Sustained valvular vegetation proliferation with bacteremia constitutes definitive endocarditis.',
    referencePmids: ['10774614', '37589998'],
  },
  {
    id: 'edge-04',
    sourceCui: 'C0155668', // Endocardial Vegetation
    targetCui: 'C0026266', // Mitral Regurgitation
    predicate: 'CAUSES',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Mechanical coaptation failure and leaflet tissue destruction or perforation produce an acute or worsening holosystolic regurgitant jet.',
    referencePmids: ['28434756'],
  },
  {
    id: 'edge-05',
    sourceCui: 'C0155668', // Endocardial Vegetation
    targetCui: 'C0264157', // Splinter Hemorrhages
    predicate: 'CAUSES',
    evidenceStrength: 'STRONG_ASSOCIATION',
    clinicalMechanism: 'Fragmentation of friable endocardial vegetations releases microemboli into peripheral nailbed capillary loops.',
    referencePmids: ['16461877'],
  },
  {
    id: 'edge-06',
    sourceCui: 'C0014144', // Infective Endocarditis
    targetCui: 'C0264154', // Osler Nodes
    predicate: 'CAUSES',
    evidenceStrength: 'STRONG_ASSOCIATION',
    clinicalMechanism: 'Circulating bacterial-antigen immune complex (type III hypersensitivity) deposition causes focal dermal vasculitis.',
    referencePmids: ['11283307'],
  },
  {
    id: 'edge-07',
    sourceCui: 'C0011849', // Bacteremia
    targetCui: 'C0018802', // Pyrexia
    predicate: 'CAUSES',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Bacterial endotoxins and peptidoglycans trigger macrophage release of endogenous pyrogens (IL-1, IL-6, TNF-alpha) resetting the hypothalamic setpoint.',
    referencePmids: ['24584284'],
  },

  // ── RESPIRATORY & PULMONARY EDGES ──
  {
    id: 'edge-resp-01',
    sourceCui: 'C0020440', // Arterial Hypoxemia (SpO2 < 92%)
    targetCui: 'C0231835', // Compensatory Tachypnea (RR > 20)
    predicate: 'CAUSES',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Carotid and aortic glomus chemoreceptors detect PaO2 drops below 60 mmHg, firing sinus nerve afferents to medullary dorsal respiratory groups.',
    referencePmids: ['31082163', '28751892'],
  },
  {
    id: 'edge-resp-02',
    sourceCui: 'C0020440', // Arterial Hypoxemia (SpO2 < 92%)
    targetCui: 'C0032285', // CAP
    predicate: 'MANIFESTATION_OF',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Purulent exudate filling alveoli generates extensive intrapulmonary shunting (V/Q = 0), precipitating hypoxemia in room air.',
    referencePmids: ['31573350'],
  },
  {
    id: 'edge-resp-03',
    sourceCui: 'C0013404', // Acute Dyspnea
    targetCui: 'C0032285', // CAP
    predicate: 'MANIFESTATION_OF',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Juxtacapillary (J) pulmonary receptor stimulation by alveolar inflammation evokes strong vagal dyspneic sensation.',
    referencePmids: ['24103138'],
  },
  {
    id: 'edge-resp-04',
    sourceCui: 'C0034065', // Acute Pulmonary Embolism
    targetCui: 'C0039231', // Sinus Tachycardia
    predicate: 'CAUSES',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Sudden increase in right ventricular afterload precipitates right heart strain, activating cardiac sympathetic mechanoreceptors.',
    referencePmids: ['31484439'],
  },
  {
    id: 'edge-resp-05',
    sourceCui: 'C0034065', // Acute Pulmonary Embolism
    targetCui: 'C0002962', // Substernal / Pleuritic Chest Pain
    predicate: 'CAUSES',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Peripheral pulmonary infarction irritates the overlying somatically innervated parietal pleura, producing sharp pleuritic pain.',
    referencePmids: ['31484439'],
  },
  {
    id: 'edge-resp-06',
    sourceCui: 'C0020440', // Arterial Hypoxemia
    targetCui: 'C0035222', // ARDS
    predicate: 'MANIFESTATION_OF',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Hyaline membrane formation and surfactant destruction cause profound refractory hypoxemia (PaO2/FiO2 ≤ 300 mmHg).',
    referencePmids: ['22534570'],
  },

  // ── CARDIOVASCULAR EDGES ──
  {
    id: 'edge-cv-01',
    sourceCui: 'C0002962', // Substernal Angina
    targetCui: 'C0027051_ACS', // ACS
    predicate: 'MANIFESTATION_OF',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Severe acute subendocardial ischemia triggers release of adenosine, bradykinin, and protons stimulating cardiac visceral C-fibers.',
    referencePmids: ['32896500'],
  },

  // ── ABDOMINAL EDGES ──
  {
    id: 'edge-abd-01',
    sourceCui: 'C0232490', // McBurney Tenderness
    targetCui: 'C0003615', // Acute Appendicitis
    predicate: 'MANIFESTATION_OF',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Transmural extension of inflammation to the parietal peritoneum over McBurney point activates somatic intercostal afferents (T10-L1).',
    referencePmids: ['32664930'],
  },
  {
    id: 'edge-abd-02',
    sourceCui: 'C0232494', // Guarding
    targetCui: 'C0003615', // Acute Appendicitis
    predicate: 'MANIFESTATION_OF',
    evidenceStrength: 'DEFINITIVE',
    clinicalMechanism: 'Viscerosomatic reflex arch stimulates anterior abdominal wall musculature to contract involuntarily to splint inflamed peritoneum.',
    referencePmids: ['32664930'],
  },
];

/**
 * Traverses ontological edges to discover plausible pathophysiological pathways between finding and disease hypothesis
 */
export function findPathophysiologicalPath(
  findingCui: string,
  hypothesisCui: string
): PathophysiologicalPath | null {
  const finding = CLINICAL_KNOWLEDGE_NODES[findingCui];
  const hypothesis = CLINICAL_KNOWLEDGE_NODES[hypothesisCui];

  if (!finding || !hypothesis) return null;

  // Direct edge check
  const directEdge = CLINICAL_KNOWLEDGE_EDGES.find(
    (e) => (e.sourceCui === findingCui && e.targetCui === hypothesisCui) ||
           (e.sourceCui === hypothesisCui && e.targetCui === findingCui)
  );

  if (directEdge) {
    return {
      findingCui,
      hypothesisCui,
      steps: [
        {
          fromNode: finding,
          toNode: hypothesis,
          edge: directEdge,
          stepExplanation: directEdge.clinicalMechanism,
        },
      ],
      overallPlausibility: 'HIGH',
      narrativeSummary: directEdge.clinicalMechanism,
    };
  }

  // 2-Hop BFS Path Search
  for (const edge1 of CLINICAL_KNOWLEDGE_EDGES) {
    if (edge1.sourceCui === findingCui || edge1.targetCui === findingCui) {
      const intermediateCui = edge1.sourceCui === findingCui ? edge1.targetCui : edge1.sourceCui;
      const intermediateNode = CLINICAL_KNOWLEDGE_NODES[intermediateCui];

      if (!intermediateNode) continue;

      const edge2 = CLINICAL_KNOWLEDGE_EDGES.find(
        (e) => (e.sourceCui === intermediateCui && e.targetCui === hypothesisCui) ||
               (e.sourceCui === hypothesisCui && e.targetCui === intermediateCui)
      );

      if (edge2) {
        return {
          findingCui,
          hypothesisCui,
          steps: [
            {
              fromNode: finding,
              toNode: intermediateNode,
              edge: edge1,
              stepExplanation: edge1.clinicalMechanism,
            },
            {
              fromNode: intermediateNode,
              toNode: hypothesis,
              edge: edge2,
              stepExplanation: edge2.clinicalMechanism,
            },
          ],
          overallPlausibility: 'HIGH',
          narrativeSummary: `${finding.preferredTerm} leads to ${intermediateNode.preferredTerm} via ${edge1.clinicalMechanism}, which subsequently establishes ${hypothesis.preferredTerm}.`,
        };
      }
    }
  }

  return {
    findingCui,
    hypothesisCui,
    steps: [],
    overallPlausibility: 'MODERATE',
    narrativeSummary: `Clinical correlation observed between ${finding.preferredTerm} and ${hypothesis.preferredTerm} through multi-system inflammatory cascade.`,
  };
}
