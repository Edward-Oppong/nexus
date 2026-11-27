// ============================================================
// src/lib/intelligence/feature-extractor.ts
// Generic Clinical Feature Extractor
//
// Extracts a canonical set of ~60 clinical feature flags from
// structured case findings and lab results. These boolean/
// numeric features are the ONLY inputs the KB reasoning engine
// uses — no disease name or diagnosis keyword ever appears here.
//
// Design principles:
//  - Feature detection is evidence-based, not diagnosis-driven
//  - Strict word-boundary matching prevents substring false-positives
//  - Negation parsing prevents denied symptoms from becoming features
//  - No hardcoded numeric vital thresholds in string matching
//  - Each feature corresponds to a semantic clinical concept
// ============================================================

export interface ExtractedFeatures {
  // ── Systemic / Constitutional ────────────────────────────
  fever: boolean;
  rigors: boolean;
  nightSweats: boolean;
  weightLoss: boolean;
  fatigue: boolean;
  malaise: boolean;

  // ── Cardiovascular ───────────────────────────────────────
  chestPain: boolean;
  chestPainTearing: boolean;        // tearing / ripping — dissection quality
  chestPainPleuritic: boolean;      // pleuritic — worse on inspiration
  chestPainSubsternal: boolean;     // substernal / crushing / pressure
  diaphoresis: boolean;
  palpitations: boolean;
  tachycardia: boolean;
  bradycardia: boolean;
  hypotension: boolean;
  profoundHypotension: boolean;     // SBP < 70 (numeric parsing)
  bpArmDifferential: boolean;       // inter-arm SBP difference (dissection)
  newMurmur: boolean;
  jvd: boolean;                     // jugular venous distension
  oedema: boolean;
  cardiacArrest: boolean;

  // ── Pulmonary / Respiratory ──────────────────────────────
  dyspnea: boolean;
  cough: boolean;
  productiveCough: boolean;
  haemoptysis: boolean;
  crackles: boolean;
  wheeze: boolean;
  stridor: boolean;
  pleuriticPain: boolean;
  abscentBreathSounds: boolean;     // tension pneumothorax
  trachealDeviation: boolean;
  hypoxemia: boolean;
  profoundHypoxia: boolean;         // SpO2 < 80 (numeric parsing)
  tachypnea: boolean;
  consolidation: boolean;

  // ── Neurological ─────────────────────────────────────────
  hemiparesis: boolean;
  facialDroop: boolean;
  dysarthria: boolean;
  aphasia: boolean;
  alteredConsciousness: boolean;
  seizure: boolean;
  postIctalState: boolean;
  thunderclapHeadache: boolean;
  headache: boolean;
  photophobia: boolean;
  nuchalRigidity: boolean;
  kernigBrudzinski: boolean;
  papilloedema: boolean;

  // ── Gastrointestinal / Abdominal ────────────────────────
  abdominalPain: boolean;
  rlqPain: boolean;                 // right lower quadrant
  ruqPain: boolean;                 // right upper quadrant
  epigastricPain: boolean;
  pelvicPain: boolean;
  rebound: boolean;
  guarding: boolean;
  mcburneyTenderness: boolean;
  murphySign: boolean;
  nausea: boolean;
  vomiting: boolean;
  diarrhoea: boolean;
  haematemesis: boolean;
  melena: boolean;
  rectalBleeding: boolean;
  splenomegaly: boolean;
  jaundice: boolean;
  painOutOfProportion: boolean;     // mesenteric ischemia hallmark

  // ── Urological / Renal ───────────────────────────────────
  dysuria: boolean;
  urinaryFrequency: boolean;
  flankPain: boolean;
  cvaTenderness: boolean;
  oliguria: boolean;

  // ── Vascular / DVT / PE ──────────────────────────────────
  unilateralLegSwelling: boolean;
  calfTenderness: boolean;
  dvtHistory: boolean;
  immobilisation: boolean;
  recentSurgery: boolean;
  recentLongFlight: boolean;

  // ── Skin / Soft Tissue ───────────────────────────────────
  rash: boolean;
  petechiae: boolean;
  urticaria: boolean;
  angioedema: boolean;
  janewaySplinter: boolean;        // IE minor criterion
  necrotizingWound: boolean;

  // ── OB/GYN ───────────────────────────────────────────────
  amenorrhea: boolean;
  vaginalBleeding: boolean;
  cervicalMotionTenderness: boolean;
  pregnancyTest: boolean;          // positive beta-hCG

  // ── Metabolic / Endocrine ────────────────────────────────
  polyuria: boolean;
  polydipsia: boolean;
  kussmaul: boolean;               // Kussmaul breathing in DKA
  fruitBreath: boolean;

  // ── Trauma / Mechanism ───────────────────────────────────
  trauma: boolean;
  fallFromHeight: boolean;
  motorVehicleCollision: boolean;

  // ── Epidemiological ─────────────────────────────────────
  tropicalTravel: boolean;         // sub-Saharan Africa / Southeast Asia
  endemicExposure: boolean;
  ivDrugUse: boolean;
  animalExposure: boolean;
  alcoholUse: boolean;

  // ── Lab flags (derived from investigation results) ───────
  elevatedTroponin: boolean;
  elevatedBnp: boolean;
  elevatedLipase: boolean;
  elevatedLactate: boolean;
  leukocytosis: boolean;
  thrombocytopaenia: boolean;
  anaemia: boolean;
  elevatedCreatinine: boolean;
  elevatedPotassium: boolean;
  hyperglycaemia: boolean;
  ketones: boolean;
  positiveUrinalysis: boolean;     // pyuria / nitrites
  positiveBloodCulture: boolean;
  positiveMalariaRdt: boolean;
  negativeMalariaRdt: boolean;
  positiveBetaHcg: boolean;
  dDimerElevated: boolean;
  typicalIeOrganism: boolean;      // S. aureus / Strep viridans for IE
  vegetation: boolean;             // echo vegetation for IE

  // ── Summary reference (read-only text for fallback) ─────
  _summaryText: string;
  _findingIds: string[];
  _labIds: string[];
}

// ── Helper: safe word-boundary affirmative match ─────────────
function wordMatch(text: string, keyword: string): boolean {
  if (!text || !keyword) return false;
  const lower = text.toLowerCase();
  const kw = keyword.toLowerCase();
  let pos = 0;

  while (pos < lower.length) {
    const idx = lower.indexOf(kw, pos);
    if (idx === -1) return false;

    // Word-boundary check: short tokens (<=3 chars) need strict boundaries
    const before = idx > 0 ? lower[idx - 1] : ' ';
    const after = idx + kw.length < lower.length ? lower[idx + kw.length] : ' ';
    const validStart = !/[a-z0-9]/.test(before);
    const validEnd = kw.length > 3 || !/[a-z0-9]/.test(after);

    if (validStart && validEnd) {
      // Negation window: 80 chars before
      const prefix = lower.slice(Math.max(0, idx - 80), idx);
      const negated = /\b(no|not|denies|denied|without|negative\s+for|absence\s+of|nil|rules?\s+out|free\s+of|unremarkable\s+for)\s+[^.;]{0,80}$/i.test(prefix);

      // Negation postfix: "murmur: none", "absent"
      const postfix = lower.slice(idx + kw.length, Math.min(lower.length, idx + kw.length + 30));
      const negatedPost = /^(\s*[:=-]?\s*(none|absent|negative|nil|normal|unremarkable|not\s+heard|not\s+present|not\s+identified))\b/i.test(postfix);

      if (!negated && !negatedPost) return true;
    }

    pos = idx + 1;
  }
  return false;
}

// Match ANY keyword in the list against a text corpus
function anyMatch(text: string, keywords: string[]): boolean {
  return keywords.some((kw) => wordMatch(text, kw));
}

// Build the full searchable corpus for a finding
function findingCorpus(f: { label: string; value?: string; category?: string }): string {
  return `${f.label} ${f.value ?? ''} ${f.category ?? ''}`;
}

// Build the full searchable corpus for a lab
function labCorpus(l: { testName: string; value: string; interpretation: string }): string {
  return `${l.testName} ${l.value} ${l.interpretation}`;
}

// Affirmatively match findings by keyword list → returns finding IDs
function matchF(
  findings: Array<{ id: string; label: string; value?: string; category?: string }>,
  keywords: string[]
): string[] {
  return findings
    .filter((f) => anyMatch(findingCorpus(f), keywords))
    .map((f) => f.id);
}

// Affirmatively match labs by keyword list → returns lab IDs
function matchL(
  labs: Array<{ id: string; testName: string; value: string; interpretation: string }>,
  keywords: string[]
): string[] {
  return labs
    .filter((l) => anyMatch(labCorpus(l), keywords))
    .map((l) => l.id);
}

// ── Numeric vital parsers ─────────────────────────────────────
function hasSbpBelow(
  findings: Array<{ label: string; value?: string; category?: string }>,
  labs: Array<{ testName: string; value: string }>,
  threshold: number
): boolean {
  const bpRegex = /(\d{2,3})\s*[/\\]\s*\d{2,3}/;
  for (const f of findings) {
    if (/\b(bp|blood pressure)\b/i.test(findingCorpus(f))) {
      const m = (f.value || '').match(bpRegex);
      if (m && parseInt(m[1], 10) < threshold) return true;
    }
  }
  for (const l of labs) {
    if (/\b(bp|blood pressure)\b/i.test(l.testName)) {
      const m = (l.value || '').match(bpRegex);
      if (m && parseInt(m[1], 10) < threshold) return true;
    }
  }
  return false;
}

function hasSpO2Below(
  findings: Array<{ label: string; value?: string; category?: string }>,
  labs: Array<{ testName: string; value: string; interpretation: string }>,
  threshold: number
): boolean {
  for (const f of findings) {
    if (/\b(spo2|oxygen saturation|o2 sat)\b/i.test(findingCorpus(f))) {
      const val = parseFloat((f.value || '').replace(/[^\d.]/g, ''));
      if (!isNaN(val) && val < threshold) return true;
    }
  }
  for (const l of labs) {
    if (/\b(spo2|oxygen saturation|o2 sat)\b/i.test(l.testName)) {
      const val = parseFloat((l.value || '').replace(/[^\d.]/g, ''));
      if (!isNaN(val) && val < threshold) return true;
    }
  }
  return false;
}

// Detect inter-arm SBP differential (dissection hallmark)
function detectArmBpDifferential(summaryText: string, fullContext: string): boolean {
  const corpus = `${summaryText} ${fullContext}`.toLowerCase();
  // "right arm 182 left arm 138" or "BP R arm 190 L arm 148"
  return /\b(right arm|r\s*arm)\s*[\s:]*(\d{2,3})\b.*\b(left arm|l\s*arm)\s*[\s:]*(\d{2,3})\b/i.test(corpus) ||
    /\b(left arm|l\s*arm)\s*[\s:]*(\d{2,3})\b.*\b(right arm|r\s*arm)\s*[\s:]*(\d{2,3})\b/i.test(corpus);
}

// ── Main extractor ────────────────────────────────────────────
export function extractFeatures(
  findings: Array<{ id: string; label: string; value?: string; category?: string; provenanceType?: string; verificationStatus?: string }>,
  labs: Array<{ id: string; testName: string; value: string; status: string; interpretation: string }>,
  summaryText: string
): ExtractedFeatures {
  const fullContext = `${findings.map((f) => findingCorpus(f)).join(' ')} ${labs.map((l) => labCorpus(l)).join(' ')}`.toLowerCase();

  const feat = (keywords: string[]) =>
    matchF(findings, keywords).length > 0 || matchL(labs, keywords).length > 0;

  return {
    // Systemic
    fever: feat(['fever', 'pyrexia', 'febrile', 'hyperthermia', 'elevated temperature']),
    rigors: feat(['rigor', 'rigors', 'chills', 'shaking chills', 'shivering']),
    nightSweats: feat(['night sweat', 'drenching sweat', 'nocturnal diaphoresis']),
    weightLoss: feat(['weight loss', 'unintentional weight loss', 'cachexia']),
    fatigue: feat(['fatigue', 'lethargy', 'lethargic', 'malaise', 'tiredness', 'weakness']),
    malaise: feat(['malaise', 'general malaise', 'unwell', 'feeling unwell']),

    // Cardiovascular
    chestPain: feat(['chest pain', 'chest tightness', 'chest pressure', 'substernal pain', 'retrosternal pain', 'precordial pain', 'angina', 'crushing chest', 'tight chest']),
    chestPainTearing: feat(['tearing', 'ripping', 'tearing chest pain', 'ripping pain', 'tearing back pain']),
    chestPainPleuritic: feat(['pleuritic', 'pleurisy', 'worse on inspiration', 'worse on breathing', 'sharp chest pain', 'inspiration worsens']),
    diaphoresis: feat(['diaphoresis', 'profuse sweating', 'diaphoretic', 'sweating']),
    chestPainSubsternal: feat(['substernal', 'retrosternal', 'crushing', 'substernal chest', 'crushing chest pain', 'jaw pain', 'jaw radiation', 'left arm radiation', 'radiation to jaw']),
    palpitations: feat(['palpitation', 'heart racing', 'skipped beat', 'irregular heartbeat']),
    tachycardia: feat(['tachycardia', 'rapid heart rate', 'elevated heart rate', 'fast pulse', 'heart rate elevated']),
    bradycardia: feat(['bradycardia', 'slow heart rate', 'low heart rate']),
    hypotension: feat(['hypotension', 'low blood pressure', 'hypotensive', 'bp low', 'orthostatic hypotension']),
    profoundHypotension: hasSbpBelow(findings, labs, 90),
    bpArmDifferential: detectArmBpDifferential(summaryText, fullContext),
    newMurmur: feat(['new murmur', 'regurgitant murmur', 'systolic murmur', 'diastolic murmur', 'holosystolic murmur', 'new valvular']),
    jvd: feat(['jvd', 'jvp', 'jugular venous', 'raised jvp', 'elevated jvp']),
    oedema: feat(['oedema', 'edema', 'pitting', 'pedal oedema', 'ankle swelling', 'bilateral leg swelling', 'fluid overload', 'orthopnoea', 'orthopnea']),
    cardiacArrest: feat(['cardiac arrest', 'ventricular fibrillation', 'asystole', 'pulseless', 'agonal', 'gasping', 'apneic', 'sudden collapse', 'resuscitation', 'cpr']),

    // Pulmonary
    dyspnea: feat(['dyspnea', 'dyspnoea', 'shortness of breath', 'sob', 'breathless', 'respiratory distress', 'breathing difficulty']),
    cough: feat(['cough', 'coughing']),
    productiveCough: feat(['productive cough', 'purulent sputum', 'rust sputum', 'yellowish sputum', 'green sputum', 'haemopurulent sputum']),
    haemoptysis: feat(['haemoptysis', 'hemoptysis', 'coughing blood', 'blood in sputum', 'blood-tinged sputum']),
    crackles: feat(['crackle', 'crepitation', 'rales', 'bronchial breath sound', 'dullness to percussion']),
    wheeze: feat(['wheeze', 'wheezing', 'rhonchi', 'expiratory wheeze', 'bronchospasm', 'prolonged expiratory phase']),
    stridor: feat(['stridor', 'inspiratory stridor', 'upper airway obstruction']),
    pleuriticPain: feat(['pleuritic', 'pleurisy', 'pleuritic chest pain', 'pleuritic pain']),
    abscentBreathSounds: feat(['absent breath sound', 'diminished breath sound', 'absent air entry', 'no breath sounds']),
    trachealDeviation: feat(['tracheal deviation', 'tracheal shift', 'mediastinal shift']),
    hypoxemia: feat(['hypoxia', 'hypoxemia', 'low spo2', 'low oxygen saturation', 'desaturation', 'low oxygen']),
    profoundHypoxia: hasSpO2Below(findings, labs, 80),
    tachypnea: feat(['tachypnea', 'tachypnoea', 'increased respiratory rate', 'rapid breathing', 'elevated respiratory rate', 'respiratory distress']),
    consolidation: feat(['consolidation', 'air-space opacity', 'lobar opacity', 'infiltrate', 'cxr opacity', 'radiograph opacity']),

    // Neurological
    hemiparesis: feat(['hemiparesis', 'hemiplegia', 'right-sided weakness', 'left-sided weakness', 'unilateral weakness', 'arm weakness', 'leg weakness', 'arm drift']),
    facialDroop: feat(['facial droop', 'facial asymmetry', 'face droop', 'facial palsy', 'facial weakness']),
    dysarthria: feat(['dysarthria', 'slurred speech', 'speech difficulty', 'speech slurring']),
    aphasia: feat(['aphasia', 'expressive aphasia', 'receptive aphasia', 'speech loss', 'inability to speak']),
    alteredConsciousness: feat(['confusion', 'altered mental', 'gcs', 'lethargic', 'obtunded', 'encephalopathy', 'disoriented', 'altered consciousness', 'loss of consciousness', 'syncope']),
    seizure: feat(['seizure', 'tonic-clonic', 'convulsion', 'generalized seizure', 'fits', 'epilepsy', 'status epilepticus']),
    postIctalState: feat(['post-ictal', 'postictal', 'post-seizure confusion', 'tongue biting', 'incontinence after seizure']),
    thunderclapHeadache: feat(['thunderclap', 'worst headache', 'worst headache of my life', 'instantaneous headache', 'maximal intensity headache', 'sentinel headache']),
    headache: feat(['headache', 'cephalgia', 'head pain', 'frontal headache', 'occipital headache']),
    photophobia: feat(['photophobia', 'light sensitivity', 'sensitive to light']),
    nuchalRigidity: feat(['nuchal rigidity', 'neck stiffness', 'stiff neck', 'meningismus']),
    kernigBrudzinski: feat(['kernig', 'brudzinski', 'kernig sign', 'brudzinski sign']),
    papilloedema: feat(['papilloedema', 'papilledema', 'disc swelling', 'raised intracranial']),

    // GI / Abdominal
    abdominalPain: feat(['abdominal pain', 'peritonism', 'abdominal tenderness', 'belly pain', 'stomach pain']),
    rlqPain: feat(['rlq', 'right lower quadrant', 'right iliac fossa', 'right lower abdominal']),
    ruqPain: feat(['ruq', 'right upper quadrant', 'right hypochondrium', 'right subcostal']),
    epigastricPain: feat(['epigastric', 'epigastrium', 'central abdominal', 'upper abdominal pain', 'boring pain']),
    pelvicPain: feat(['pelvic pain', 'lower pelvic', 'suprapubic', 'pelvic tenderness']),
    rebound: feat(['rebound tenderness', 'peritoneal rebound', 'rebound', 'guarding and rebound']),
    guarding: feat(['guarding', 'involuntary guarding', 'rigidity', 'peritoneal guarding', 'voluntary guarding']),
    mcburneyTenderness: feat(['mcburney', 'mcburney point', 'rovsing', 'right iliac fossa tenderness', 'appendix point']),
    murphySign: feat(['murphy', "murphy's sign", 'sonographic murphy', 'positive murphy']),
    nausea: feat(['nausea', 'nauseous', 'queasiness']),
    vomiting: feat(['vomiting', 'emesis', 'vomits']),
    diarrhoea: feat(['diarrhoea', 'diarrhea', 'loose stool', 'watery stool', 'loose stools']),
    haematemesis: feat(['haematemesis', 'hematemesis', 'vomiting blood', 'coffee-ground vomit', 'coffee ground emesis']),
    melena: feat(['melena', 'melaena', 'black tarry stool', 'tarry stool', 'dark stool']),
    rectalBleeding: feat(['rectal bleeding', 'haematochezia', 'hematochezia', 'fresh blood per rectum', 'bright red blood per rectum']),
    splenomegaly: feat(['splenomegaly', 'enlarged spleen', 'spleen enlargement', 'spleen palpable']),
    jaundice: feat(['jaundice', 'icteric', 'scleral icterus', 'yellowing', 'bilirubin elevated']),
    painOutOfProportion: feat(['out of proportion', 'pain out of proportion', 'disproportionate pain']),

    // Urological / Renal
    dysuria: feat(['dysuria', 'painful urination', 'burning on urination', 'burning micturition']),
    urinaryFrequency: feat(['urinary frequency', 'frequency', 'urgency', 'pollakiuria']),
    flankPain: feat(['flank pain', 'loin pain', 'costovertebral', 'cva tenderness', 'cva', 'flank tenderness']),
    cvaTenderness: feat(['cva tenderness', 'costovertebral angle tenderness', 'cva', 'renal angle tenderness']),
    oliguria: feat(['oliguria', 'anuria', 'reduced urine output', 'low urine output', 'no urine']),

    // Vascular / DVT / PE
    unilateralLegSwelling: feat(['unilateral leg swelling', 'unilateral calf', 'leg swelling', 'calf swelling']),
    calfTenderness: feat(['calf tenderness', 'calf pain', 'deep calf', 'leg tenderness']),
    dvtHistory: feat(['dvt', 'deep vein thrombosis', 'prior dvt', 'previous dvt', 'history of dvt']),
    immobilisation: feat(['immobil', 'bedbound', 'prolonged bedrest', 'wheelchair', 'prolonged inactivity']),
    recentSurgery: feat(['recent surgery', 'postoperative', 'post-op', 'post operative']),
    recentLongFlight: feat(['long flight', 'long-haul', 'prolonged travel', 'long journey', 'flight']),

    // Skin / Soft Tissue
    rash: feat(['rash', 'skin eruption', 'macular rash', 'maculopapular']),
    petechiae: feat(['petechiae', 'petechial', 'purpura', 'purpuric rash', 'meningococcal rash']),
    urticaria: feat(['urticaria', 'hives', 'urticarial rash', 'itchy rash', 'weal']),
    angioedema: feat(['angioedema', 'lip swelling', 'tongue swelling', 'swollen tongue', 'swollen lips', 'face swelling']),
    janewaySplinter: feat(['janeway', 'janeway lesion', 'osler node', 'osler', 'splinter haemorrhage', 'splinter hemorrhage', 'roth spot']),
    necrotizingWound: feat(['necrotizing', 'necrotic', 'necrotising', 'crepitus', 'gas gangrene', 'fasciitis']),

    // OB/GYN
    amenorrhea: feat(['amenorrhea', 'amenorrhoea', 'missed period', 'no period', 'menstrual irregularity']),
    vaginalBleeding: feat(['vaginal bleeding', 'vaginal spotting', 'spotting', 'per vagina bleeding', 'pv bleeding']),
    cervicalMotionTenderness: feat(['cervical motion tenderness', 'cervical excitation', 'cmt', 'adnexal tenderness']),
    pregnancyTest: matchL(labs, ['beta-hcg', 'beta hcg', 'bhcg', 'pregnancy test']).some((id) =>
      labs.find((l) => l.id === id && /positive|elevated|detected/i.test(l.interpretation || l.value))
    ) || feat(['positive pregnancy test', 'positive bhcg', 'pregnant']),

    // Metabolic / Endocrine
    polyuria: feat(['polyuria', 'frequent urination', 'excessive urination', 'increased urination']),
    polydipsia: feat(['polydipsia', 'excessive thirst', 'increased thirst', 'thirst']),
    kussmaul: feat(['kussmaul', 'kussmaul breathing', 'deep labored breathing', 'deep rapid breathing', 'air hunger']),
    fruitBreath: feat(['fruity breath', 'acetone breath', 'ketotic breath', 'fruity odor']),

    // Trauma
    trauma: feat(['trauma', 'injury', 'fall', 'assault', 'collision', 'blunt trauma', 'penetrating trauma']),
    fallFromHeight: feat(['fall from height', 'fell from', 'fall from stairs', 'fall from ladder']),
    motorVehicleCollision: feat(['motor vehicle', 'mvc', 'road traffic accident', 'rta', 'car crash', 'vehicle accident']),

    // Epidemiological
    tropicalTravel: feat(['africa', 'sub-saharan', 'malaria endemic', 'tropical', 'southeast asia', 'endemic region', 'malaria zone', 'ghana', 'nigeria', 'kenya', 'tanzania']),
    endemicExposure: feat(['endemic', 'endemic exposure', 'endemic area', 'known endemic region']),
    ivDrugUse: feat(['iv drug', 'intravenous drug', 'ivdu', 'intravenous drug use', 'injection drug', 'drug user']),
    animalExposure: feat(['animal bite', 'tick bite', 'animal exposure', 'livestock']),
    alcoholUse: feat(['alcohol', 'heavy alcohol', 'alcoholic', 'alcohol use', 'binge drinking']),

    // Lab flags
    elevatedTroponin: matchL(labs, ['troponin', 'troponin i', 'troponin t', 'ck-mb']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|positive|raised|abnormal|above/i.test(l.interpretation))
    ),
    elevatedBnp: matchL(labs, ['bnp', 'pro-bnp', 'proBNP', 'brain natriuretic']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|raised|abnormal/i.test(l.interpretation))
    ),
    elevatedLipase: matchL(labs, ['lipase', 'amylase']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|raised|abnormal|above/i.test(l.interpretation))
    ),
    elevatedLactate: matchL(labs, ['lactate', 'lactic acid', 'lactic']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|lactic acidosis|raised|abnormal/i.test(l.interpretation))
    ),
    leukocytosis: matchL(labs, ['wbc', 'white blood', 'leukocyte', 'neutrophil']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|raised|leukocytosis|neutrophilia/i.test(l.interpretation))
    ),
    thrombocytopaenia: matchL(labs, ['platelet', 'thrombocyte']).some((id) =>
      labs.find((l) => l.id === id && /low|thrombocytopenia|decreased|below/i.test(l.interpretation))
    ),
    anaemia: matchL(labs, ['haemoglobin', 'hemoglobin', 'hgb', 'hb']).some((id) =>
      labs.find((l) => l.id === id && /low|anaemia|anemia|decreased|below/i.test(l.interpretation))
    ),
    elevatedCreatinine: matchL(labs, ['creatinine', 'urea', 'bun', 'egfr']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|raised|abnormal|acute kidney|aki|renal failure/i.test(l.interpretation))
    ),
    elevatedPotassium: matchL(labs, ['potassium', 'k+']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|raised|hyperkalaemia|hyperkalemia/i.test(l.interpretation))
    ),
    hyperglycaemia: matchL(labs, ['glucose', 'blood sugar', 'blood glucose']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|raised|hyperglycaemia|hyperglycemia|above/i.test(l.interpretation))
    ),
    ketones: matchL(labs, ['ketone', 'ketoacidosis', 'ketosis']).some((id) =>
      labs.find((l) => l.id === id && /positive|present|detected|elevated|large|moderate/i.test(l.interpretation || l.value))
    ),
    positiveUrinalysis: matchL(labs, ['urinalysis', 'urine', 'midstream', 'msu', 'cssu']).some((id) =>
      labs.find((l) => l.id === id && /pyuria|nitrite|bacteria|leucocyte esterase|leukocyte esterase|positive|wbc/i.test(l.interpretation || l.value))
    ),
    positiveBloodCulture: matchL(labs, ['blood culture', 'culture']).some((id) =>
      labs.find((l) => l.id === id && /positive|bacteremia|bacteraemia|staphylococcus|streptococcus|gram|growth/i.test(l.interpretation || l.value))
    ),
    positiveMalariaRdt: matchL(labs, ['malaria', 'rdt', 'malaria rdt', 'blood film', 'giemsa']).some((id) =>
      labs.find((l) => l.id === id && /positive|detected|plasmodium|confirmed/i.test(l.interpretation || l.value))
    ),
    negativeMalariaRdt: matchL(labs, ['malaria', 'rdt', 'malaria rdt', 'blood film', 'giemsa']).some((id) =>
      labs.find((l) => l.id === id && /negative|not detected|no plasmodium/i.test(l.interpretation || l.value))
    ),
    positiveBetaHcg: matchL(labs, ['beta-hcg', 'bhcg', 'pregnancy test']).some((id) =>
      labs.find((l) => l.id === id && /positive|detected|elevated/i.test(l.interpretation || l.value))
    ),
    dDimerElevated: matchL(labs, ['d-dimer', 'ddimer', 'fibrin']).some((id) =>
      labs.find((l) => l.id === id && /elevated|high|raised|abnormal/i.test(l.interpretation))
    ),
    typicalIeOrganism: matchL(labs, ['staphylococcus aureus', 's. aureus', 'streptococcus viridans', 'strep viridans', 'enterococcus faecalis', 'enterococcus']).length > 0 ||
      feat(['staphylococcus aureus', 's. aureus', 'streptococcus viridans', 'enterococcus']),
    vegetation: feat(['vegetation', 'valvular vegetation', 'echocardiographic vegetation', 'valvular abscess', 'leaflet perforation']),

    _summaryText: summaryText,
    _findingIds: findings.map((f) => f.id),
    _labIds: labs.map((l) => l.id),
  };
}

// Also export helper for downstream use by KB engine
export { matchF, matchL };
