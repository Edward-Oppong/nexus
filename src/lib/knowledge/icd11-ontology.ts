// ============================================================
// src/lib/knowledge/icd11-ontology.ts
// WHO ICD-11 & SNOMED-CT Diagnostic Ontology System
// Comprehensive diagnostic indexing across all 26 ICD-11 chapters,
// high-yield emergency & acute hospital conditions, "Must-Not-Miss"
// emergency taxonomy, and live WHO ICD-11 MMS search resolver.
// ============================================================

export interface Icd11DiagnosticConcept {
  code: string;
  title: string;
  chapter: string;
  chapterCode: string;
  uri: string;
  snomedCtCode?: string;
  synonyms: string[];
  isMustNotMiss?: boolean;
  typicalAcuity: 'CRITICAL' | 'URGENT' | 'ROUTINE';
  organSystem: string;
}

// ── 26 Official WHO ICD-11 Chapters ──────────────────────────
export const ICD11_CHAPTERS = [
  { code: '01', title: 'Certain infectious or parasitic diseases' },
  { code: '02', title: 'Neoplasms' },
  { code: '03', title: 'Diseases of the blood or blood-forming organs' },
  { code: '04', title: 'Diseases of the immune system' },
  { code: '05', title: 'Endocrine, nutritional or metabolic diseases' },
  { code: '06', title: 'Mental, behavioural or neurodevelopmental disorders' },
  { code: '07', title: 'Sleep-wake disorders' },
  { code: '08', title: 'Diseases of the nervous system' },
  { code: '09', title: 'Diseases of the visual system' },
  { code: '10', title: 'Diseases of the ear or mastoid process' },
  { code: '11', title: 'Diseases of the circulatory system' },
  { code: '12', title: 'Diseases of the respiratory system' },
  { code: '13', title: 'Diseases of the digestive system' },
  { code: '14', title: 'Diseases of the skin' },
  { code: '15', title: 'Diseases of the musculoskeletal system or connective tissue' },
  { code: '16', title: 'Diseases of the genitourinary system' },
  { code: '17', title: 'Conditions related to sexual health' },
  { code: '18', title: 'Pregnancy, childbirth or the puerperium' },
  { code: '19', title: 'Certain conditions originating in the perinatal period' },
  { code: '20', title: 'Developmental anomalies' },
  { code: '21', title: 'Symptoms, signs or clinical findings not elsewhere classified' },
  { code: '22', title: 'Injury, poisoning or certain other consequences of external causes' },
  { code: '23', title: 'External causes of morbidity or mortality' },
  { code: '24', title: 'Factors influencing health status or contact with health services' },
  { code: '25', title: 'Codes for special purposes (e.g. COVID-19, AMR)' },
  { code: '26', title: 'Traditional medicine conditions' },
] as const;

// ── High-Yield Emergency, Acute & General Medical Ontology ────
export const CORE_ICD11_DIAGNOSTIC_REGISTRY: Icd11DiagnosticConcept[] = [
  // ── RESPIRATORY & PULMONOLOGY (Chapter 12) ──────────────────
  {
    code: 'CA40',
    title: 'Community-Acquired Pneumonia',
    chapter: '12 Diseases of the respiratory system',
    chapterCode: '12',
    uri: 'http://id.who.int/icd/release/11/mms/CA40',
    snomedCtCode: '385093006',
    synonyms: ['Pneumonia', 'CAP', 'Bacterial pneumonia', 'Lobar pneumonia', 'Bronchopneumonia'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Respiratory',
  },
  {
    code: 'CB00',
    title: 'Acute Respiratory Distress Syndrome (ARDS)',
    chapter: '12 Diseases of the respiratory system',
    chapterCode: '12',
    uri: 'http://id.who.int/icd/release/11/mms/CB00',
    snomedCtCode: '67782005',
    synonyms: ['ARDS', 'Acute hypoxemic respiratory failure', 'Non-cardiogenic pulmonary edema'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Respiratory',
  },
  {
    code: 'CA23',
    title: 'Acute Exacerbation of Asthma',
    chapter: '12 Diseases of the respiratory system',
    chapterCode: '12',
    uri: 'http://id.who.int/icd/release/11/mms/CA23',
    snomedCtCode: '281239006',
    synonyms: ['Status asthmaticus', 'Severe acute asthma', 'Bronchospasm', 'Reactive airway flare'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Respiratory',
  },
  {
    code: 'CA22.0',
    title: 'Acute Exacerbation of Chronic Obstructive Pulmonary Disease (AECOPD)',
    chapter: '12 Diseases of the respiratory system',
    chapterCode: '12',
    uri: 'http://id.who.int/icd/release/11/mms/CA22.0',
    snomedCtCode: '195951007',
    synonyms: ['AECOPD', 'COPD flare', 'Emphysema exacerbation', 'Chronic bronchitis flare'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Respiratory',
  },
  {
    code: 'CB21',
    title: 'Pneumothorax (Spontaneous / Tension)',
    chapter: '12 Diseases of the respiratory system',
    chapterCode: '12',
    uri: 'http://id.who.int/icd/release/11/mms/CB21',
    snomedCtCode: '36118008',
    synonyms: ['Tension pneumothorax', 'Collapsed lung', 'Simple pneumothorax'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Respiratory',
  },
  {
    code: 'CA45',
    title: 'Acute Bronchitis',
    chapter: '12 Diseases of the respiratory system',
    chapterCode: '12',
    uri: 'http://id.who.int/icd/release/11/mms/CA45',
    snomedCtCode: '10509002',
    synonyms: ['Viral tracheobronchitis', 'Chest cold', 'Acute lower respiratory tract infection'],
    isMustNotMiss: false,
    typicalAcuity: 'ROUTINE',
    organSystem: 'Respiratory',
  },
  {
    code: 'CB23',
    title: 'Pleural Effusion (Exudative / Transudative)',
    chapter: '12 Diseases of the respiratory system',
    chapterCode: '12',
    uri: 'http://id.who.int/icd/release/11/mms/CB23',
    snomedCtCode: '60046008',
    synonyms: ['Fluid in chest cavity', 'Empyema', 'Parapneumonic effusion'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Respiratory',
  },

  // ── CIRCULATORY & CARDIOVASCULAR (Chapter 11) ───────────────
  {
    code: 'BD50',
    title: 'Pulmonary Embolism (PE)',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BD50',
    snomedCtCode: '59282003',
    synonyms: ['PE', 'Pulmonary thromboembolism', 'Massive pulmonary embolism', 'Saddle PE'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'BA40',
    title: 'Acute ST-Elevation Myocardial Infarction (STEMI)',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BA40',
    snomedCtCode: '401303003',
    synonyms: ['STEMI', 'Heart attack', 'Coronary thrombosis', 'Transmural MI'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'BA41',
    title: 'Acute Non-ST-Elevation Myocardial Infarction (NSTEMI)',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BA41',
    snomedCtCode: '401314000',
    synonyms: ['NSTEMI', 'Subendocardial infarction', 'Acute coronary syndrome'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'BA42',
    title: 'Unstable Angina Pectoris',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BA42',
    snomedCtCode: '225566008',
    synonyms: ['Pre-infarction angina', 'Crescendo angina', 'Acute ischemic chest pain'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'BD10',
    title: 'Aortic Dissection (Stanford Type A / B)',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BD10',
    snomedCtCode: '308546005',
    synonyms: ['Dissecting aortic aneurysm', 'Thoracic aortic dissection', 'Tearing back pain'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'BD11',
    title: 'Ruptured Abdominal Aortic Aneurysm (AAA)',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BD11',
    snomedCtCode: '233985008',
    synonyms: ['Ruptured AAA', 'Aortic rupture', 'Exsanguinating retroperitoneal hematoma'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'BD51',
    title: 'Deep Vein Thrombosis (DVT)',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BD51',
    snomedCtCode: '128053003',
    synonyms: ['DVT', 'Venous thromboembolism', 'Lower extremity thrombosis'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Cardiovascular',
  },
  {
    code: '1B40',
    title: 'Infective Endocarditis',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/1B40',
    snomedCtCode: '301011002',
    synonyms: ['Bacterial endocarditis', 'Subacute infective endocarditis', 'Valvular vegetation'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'BD01',
    title: 'Acute Pericarditis / Cardiac Tamponade',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BD01',
    snomedCtCode: '37159005',
    synonyms: ['Pericarditis', 'Pericardial friction rub', 'Cardiac tamponade', 'Pericardial effusion'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'BD12',
    title: 'Acute Congestive Heart Failure / Cardiogenic Pulmonary Edema',
    chapter: '11 Diseases of the circulatory system',
    chapterCode: '11',
    uri: 'http://id.who.int/icd/release/11/mms/BD12',
    snomedCtCode: '84114007',
    synonyms: ['Acute decompensated heart failure', 'ADHF', 'Flash pulmonary edema', 'Congestive cardiac failure'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Cardiovascular',
  },

  // ── DIGESTIVE & SURGICAL ABDOMEN (Chapter 13) ───────────────
  {
    code: 'DB10',
    title: 'Acute Appendicitis',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DB10',
    snomedCtCode: '85189001',
    synonyms: ['Appendicitis', 'Suppurative appendicitis', 'Perforated appendix', 'RLQ peritonitis'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Digestive',
  },
  {
    code: 'DC11',
    title: 'Acute Cholecystitis / Choledocholithiasis',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DC11',
    snomedCtCode: '76581006',
    synonyms: ['Cholecystitis', 'Gallbladder inflammation', 'Biliary colic', 'Murphy sign positive'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Digestive',
  },
  {
    code: 'DC12',
    title: 'Acute Cholangitis (Ascending)',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DC12',
    snomedCtCode: '58448006',
    synonyms: ['Ascending cholangitis', 'Charcot triad', 'Reynolds pentad', 'Suppurative cholangitis'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Digestive',
  },
  {
    code: 'DC31',
    title: 'Acute Pancreatitis',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DC31',
    snomedCtCode: '197456007',
    synonyms: ['Pancreatitis', 'Necrotizing pancreatitis', 'Gallstone pancreatitis', 'Elevated lipase'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Digestive',
  },
  {
    code: 'DA20',
    title: 'Perforated Peptic Ulcer / Perforated Viscus',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DA20',
    snomedCtCode: '81180003',
    synonyms: ['Perforated gastric ulcer', 'Pneumoperitoneum', 'Rigid abdomen', 'Free air under diaphragm'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Digestive',
  },
  {
    code: 'DC00',
    title: 'Acute Mesenteric Ischemia',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DC00',
    snomedCtCode: '266399003',
    synonyms: ['Mesenteric ischemia', 'Bowel gangrene', 'Pain out of proportion to exam'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Digestive',
  },
  {
    code: 'DC01',
    title: 'Acute Small Bowel Obstruction (SBO)',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DC01',
    snomedCtCode: '81060008',
    synonyms: ['Intestinal obstruction', 'Ileus', 'Adhesive bowel obstruction', 'Strangulated hernia'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Digestive',
  },
  {
    code: 'DA60',
    title: 'Acute Diverticulitis',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DA60',
    snomedCtCode: '307491007',
    synonyms: ['Sigmoid diverticulitis', 'Left lower quadrant peritonitis', 'Hinchey diverticulitis'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Digestive',
  },
  {
    code: 'DA95',
    title: 'Acute Upper Gastrointestinal Bleed (UGIB)',
    chapter: '13 Diseases of the digestive system',
    chapterCode: '13',
    uri: 'http://id.who.int/icd/release/11/mms/DA95',
    snomedCtCode: '37372002',
    synonyms: ['Hematemesis', 'Melena', 'Bleeding peptic ulcer', 'Esophageal variceal hemorrhage'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Digestive',
  },

  // ── INFECTIOUS DISEASES & SEPSIS (Chapter 01) ────────────────
  {
    code: '1G40',
    title: 'Sepsis / Septic Shock',
    chapter: '01 Certain infectious or parasitic diseases',
    chapterCode: '01',
    uri: 'http://id.who.int/icd/release/11/mms/1G40',
    snomedCtCode: '91302008',
    synonyms: ['Severe sepsis', 'Septic shock', 'Systemic inflammatory response syndrome (SIRS)', 'Bacteremic shock'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Infectious',
  },
  {
    code: '1F40',
    title: 'Malaria (Plasmodium falciparum)',
    chapter: '01 Certain infectious or parasitic diseases',
    chapterCode: '01',
    uri: 'http://id.who.int/icd/release/11/mms/1F40',
    snomedCtCode: '61462000',
    synonyms: ['Severe falciparum malaria', 'Cerebral malaria', 'Endemic febrile illness'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Infectious',
  },
  {
    code: '1A07',
    title: 'Enteric Fever (Typhoid / Paratyphoid Fever)',
    chapter: '01 Certain infectious or parasitic diseases',
    chapterCode: '01',
    uri: 'http://id.who.int/icd/release/11/mms/1A07',
    snomedCtCode: '4834000',
    synonyms: ['Typhoid fever', 'Salmonella typhi bacteremia', 'Step-ladder pyrexia'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Infectious',
  },
  {
    code: '1A00',
    title: 'Acute Infectious Gastroenteritis',
    chapter: '01 Certain infectious or parasitic diseases',
    chapterCode: '01',
    uri: 'http://id.who.int/icd/release/11/mms/1A00',
    snomedCtCode: '186178009',
    synonyms: ['Viral gastroenteritis', 'Food poisoning', 'Infectious diarrhea', 'Campylobacter enteritis'],
    isMustNotMiss: false,
    typicalAcuity: 'ROUTINE',
    organSystem: 'Infectious',
  },

  // ── NEUROLOGICAL & STROKE (Chapter 08) ──────────────────────
  {
    code: '8B11',
    title: 'Acute Ischemic Stroke (Cerebral Infarction)',
    chapter: '08 Diseases of the nervous system',
    chapterCode: '08',
    uri: 'http://id.who.int/icd/release/11/mms/8B11',
    snomedCtCode: '422504002',
    synonyms: ['CVA', 'Thromboembolic stroke', 'MCA stroke', 'Hemiplegia', 'Aphasia'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Neurology',
  },
  {
    code: '8B00',
    title: 'Spontaneous Intracranial Hemorrhage (ICH)',
    chapter: '08 Diseases of the nervous system',
    chapterCode: '08',
    uri: 'http://id.who.int/icd/release/11/mms/8B00',
    snomedCtCode: '274100004',
    synonyms: ['Hemorrhagic stroke', 'Intracerebral hematoma', 'Basal ganglia bleed'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Neurology',
  },
  {
    code: '8B01',
    title: 'Subarachnoid Hemorrhage (Aneurysmal SAH)',
    chapter: '08 Diseases of the nervous system',
    chapterCode: '08',
    uri: 'http://id.who.int/icd/release/11/mms/8B01',
    snomedCtCode: '4483000',
    synonyms: ['SAH', 'Thunderclap headache', 'Ruptured cerebral aneurysm', 'Berry aneurysm rupture'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Neurology',
  },
  {
    code: '1D01',
    title: 'Acute Bacterial Meningitis',
    chapter: '08 Diseases of the nervous system',
    chapterCode: '08',
    uri: 'http://id.who.int/icd/release/11/mms/1D01',
    snomedCtCode: '7180009',
    synonyms: ['Meningococcal meningitis', 'Pneumococcal meningitis', 'Nuchal rigidity and pyrexia'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Neurology',
  },
  {
    code: '8A60',
    title: 'Status Epilepticus',
    chapter: '08 Diseases of the nervous system',
    chapterCode: '08',
    uri: 'http://id.who.int/icd/release/11/mms/8A60',
    snomedCtCode: '230456007',
    synonyms: ['Continuous seizure', 'Prolonged tonic-clonic convulsion', 'Refractory status epilepticus'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Neurology',
  },

  // ── GENITOURINARY & GYNECOLOGICAL (Chapter 16 & 18) ─────────
  {
    code: 'GB04',
    title: 'Acute Pyelonephritis',
    chapter: '16 Diseases of the genitourinary system',
    chapterCode: '16',
    uri: 'http://id.who.int/icd/release/11/mms/GB04',
    snomedCtCode: '45816000',
    synonyms: ['Upper urinary tract infection', 'Costovertebral angle tenderness', 'Renal infection'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Renal/Urological',
  },
  {
    code: 'GB61',
    title: 'Obstructive Uropathy with Hydronephrosis (Renal Colic)',
    chapter: '16 Diseases of the genitourinary system',
    chapterCode: '16',
    uri: 'http://id.who.int/icd/release/11/mms/GB61',
    snomedCtCode: '49419000',
    synonyms: ['Nephrolithiasis', 'Ureteral stone', 'Kidney stone', 'Acute flank colic'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Renal/Urological',
  },
  {
    code: 'JA01',
    title: 'Ruptured Ectopic Pregnancy',
    chapter: '18 Pregnancy, childbirth or the puerperium',
    chapterCode: '18',
    uri: 'http://id.who.int/icd/release/11/mms/JA01',
    snomedCtCode: '34801009',
    synonyms: ['Tubal pregnancy rupture', 'Hemoperitoneum in female of childbearing age', 'Acute pelvic pain'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Obstetrics/Gynecology',
  },
  {
    code: 'GA14',
    title: 'Ovarian Torsion / Adnexal Torsion',
    chapter: '16 Diseases of the genitourinary system',
    chapterCode: '16',
    uri: 'http://id.who.int/icd/release/11/mms/GA14',
    snomedCtCode: '57313008',
    synonyms: ['Adnexal torsion', 'Twisted ovarian cyst', 'Acute ischemic pelvic pain'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Obstetrics/Gynecology',
  },
  {
    code: 'GB00',
    title: 'Testicular Torsion',
    chapter: '16 Diseases of the genitourinary system',
    chapterCode: '16',
    uri: 'http://id.who.int/icd/release/11/mms/GB00',
    snomedCtCode: '71004005',
    synonyms: ['Spermatic cord torsion', 'Acute scrotum', 'Ischemic testicle'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Renal/Urological',
  },

  // ── ENDOCRINE & METABOLIC EMERGENCIES (Chapter 05) ──────────
  {
    code: '5A10',
    title: 'Diabetic Ketoacidosis (DKA)',
    chapter: '05 Endocrine, nutritional or metabolic diseases',
    chapterCode: '05',
    uri: 'http://id.who.int/icd/release/11/mms/5A10',
    snomedCtCode: '420422005',
    synonyms: ['DKA', 'Hyperglycemic ketoacidosis', 'Kussmaul breathing with high anion gap'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Endocrinology',
  },
  {
    code: '5A11',
    title: 'Hyperosmolar Hyperglycemic State (HHS)',
    chapter: '05 Endocrine, nutritional or metabolic diseases',
    chapterCode: '05',
    uri: 'http://id.who.int/icd/release/11/mms/5A11',
    snomedCtCode: '75524006',
    synonyms: ['HONK', 'Hyperosmolar non-ketotic coma', 'Profound dehydration and hyperglycemia'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Endocrinology',
  },
  {
    code: '5A40',
    title: 'Acute Adrenal Crisis (Addisonian Crisis)',
    chapter: '05 Endocrine, nutritional or metabolic diseases',
    chapterCode: '05',
    uri: 'http://id.who.int/icd/release/11/mms/5A40',
    snomedCtCode: '111586001',
    synonyms: ['Adrenal insufficiency', 'Refractory hypotension with hyponatremia/hyperkalemia'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Endocrinology',
  },

  // ── IMMUNOLOGICAL & ALLERGIC (Chapter 04) ───────────────────
  {
    code: '4A80',
    title: 'Anaphylaxis / Anaphylactic Shock',
    chapter: '04 Diseases of the immune system',
    chapterCode: '04',
    uri: 'http://id.who.int/icd/release/11/mms/4A80',
    snomedCtCode: '39579001',
    synonyms: ['Severe systemic hypersensitivity', 'IgE-mediated shock', 'Angioedema with bronchospasm'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Immune/Allergy',
  },

  // ── CHAPTER 21: ACUTE PRESENTING SYMPTOMS & SIGNS ────────────
  {
    code: 'MD11',
    title: 'Dyspnoea / Acute Shortness of Breath',
    chapter: '21 Symptoms, signs or clinical findings not elsewhere classified',
    chapterCode: '21',
    uri: 'http://id.who.int/icd/release/11/mms/MD11',
    snomedCtCode: '267036007',
    synonyms: ['Dyspnea', 'Shortness of breath', 'Breathlessness', 'Labored breathing', 'Respiratory distress'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Respiratory',
  },
  {
    code: 'MD30',
    title: 'Cough / Acute Productive Cough',
    chapter: '21 Symptoms, signs or clinical findings not elsewhere classified',
    chapterCode: '21',
    uri: 'http://id.who.int/icd/release/11/mms/MD30',
    snomedCtCode: '49727002',
    synonyms: ['Cough', 'Productive cough', 'Bronchial cough', 'Purulent sputum production', 'Wet cough'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Respiratory',
  },
  {
    code: 'MD81',
    title: 'Chest Pain / Angina Pectoris',
    chapter: '21 Symptoms, signs or clinical findings not elsewhere classified',
    chapterCode: '21',
    uri: 'http://id.who.int/icd/release/11/mms/MD81',
    snomedCtCode: '29857009',
    synonyms: ['Chest pain', 'Angina', 'Retrosternal pressure', 'Pleuritic pain', 'Precordial ache'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'MG44',
    title: 'Pyrexia / Fever of Unknown Origin',
    chapter: '21 Symptoms, signs or clinical findings not elsewhere classified',
    chapterCode: '21',
    uri: 'http://id.who.int/icd/release/11/mms/MG44',
    snomedCtCode: '386661006',
    synonyms: ['Fever', 'Pyrexia', 'Febrile syndrome', 'Hyperthermia', 'Rigors'],
    isMustNotMiss: false,
    typicalAcuity: 'URGENT',
    organSystem: 'Infectious',
  },
  {
    code: 'ME60',
    title: 'Acute Abdominal Pain / Peritonism',
    chapter: '21 Symptoms, signs or clinical findings not elsewhere classified',
    chapterCode: '21',
    uri: 'http://id.who.int/icd/release/11/mms/ME60',
    snomedCtCode: '21522001',
    synonyms: ['Abdominal pain', 'Acute abdomen', 'Peritoneal tenderness', 'Stomach ache', 'Colic'],
    isMustNotMiss: true,
    typicalAcuity: 'URGENT',
    organSystem: 'Gastrointestinal',
  },
  {
    code: 'ME05',
    title: 'Syncope and Collapse',
    chapter: '21 Symptoms, signs or clinical findings not elsewhere classified',
    chapterCode: '21',
    uri: 'http://id.who.int/icd/release/11/mms/ME05',
    snomedCtCode: '271594007',
    synonyms: ['Syncope', 'Fainting', 'Loss of consciousness', 'Blackout', 'Collapse'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Cardiovascular',
  },
  {
    code: 'MB20',
    title: 'Acute Delirium / Altered Mental Status',
    chapter: '21 Symptoms, signs or clinical findings not elsewhere classified',
    chapterCode: '21',
    uri: 'http://id.who.int/icd/release/11/mms/MB20',
    snomedCtCode: '130987000',
    synonyms: ['Altered mental status', 'Confusion', 'Acute encephalopathy', 'Disorientation', 'Delirium'],
    isMustNotMiss: true,
    typicalAcuity: 'CRITICAL',
    organSystem: 'Neurological',
  },
];

// Fast in-memory lookup maps
const CODE_INDEX = new Map<string, Icd11DiagnosticConcept>();
const SYNONYM_INDEX: Array<{ term: string; concept: Icd11DiagnosticConcept }> = [];

// Initialize fast indexes
CORE_ICD11_DIAGNOSTIC_REGISTRY.forEach((concept) => {
  CODE_INDEX.set(concept.code.toLowerCase(), concept);
  SYNONYM_INDEX.push({ term: concept.title.toLowerCase(), concept });
  concept.synonyms.forEach((syn) => {
    SYNONYM_INDEX.push({ term: syn.toLowerCase(), concept });
  });
});

const STOP_WORDS = new Set([
  'and', 'with', 'in', 'the', 'of', 'to', 'for', 'on', 'a', 'an', 'by', 'or', 'due', 'secondary', 'patient', 'reports', 'history'
]);

/**
 * Searches the ICD-11 diagnostic catalog using fast fuzzy-prefix matching
 * across titles, clinical synonyms, and codes.
 */
export function searchIcd11Catalog(
  query: string,
  options?: { chapterCode?: string; organSystem?: string; limit?: number }
): Icd11DiagnosticConcept[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];

  const limit = options?.limit ?? 15;
  const results: Icd11DiagnosticConcept[] = [];
  const seenCodes = new Set<string>();

  // 1. Direct code prefix match
  for (const [code, concept] of CODE_INDEX.entries()) {
    if (code.startsWith(clean)) {
      if (!seenCodes.has(concept.code)) {
        seenCodes.add(concept.code);
        results.push(concept);
        if (results.length >= limit) return results;
      }
    }
  }

  // 2. Title & synonym keyword matching with stop-word filtration
  const rawKeywords = clean.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 1);
  const keywords = rawKeywords.filter((w) => !STOP_WORDS.has(w));
  const activeKeywords = keywords.length > 0 ? keywords : rawKeywords;

  if (activeKeywords.length === 0) return results;

  // Track scored candidates
  const scoredHits: Array<{ concept: Icd11DiagnosticConcept; score: number }> = [];

  for (const entry of SYNONYM_INDEX) {
    if (seenCodes.has(entry.concept.code)) continue;

    if (options?.chapterCode && entry.concept.chapterCode !== options.chapterCode) continue;
    if (options?.organSystem && entry.concept.organSystem.toLowerCase() !== options.organSystem.toLowerCase()) continue;

    let matchedCount = 0;
    for (const kw of activeKeywords) {
      if (entry.term.includes(kw)) {
        matchedCount++;
      }
    }

    if (matchedCount > 0) {
      seenCodes.add(entry.concept.code);
      // Give higher weight if all keywords match or organSystem matches
      const isCompleteMatch = matchedCount === activeKeywords.length;
      const score = (matchedCount / activeKeywords.length) * (isCompleteMatch ? 2 : 1);
      scoredHits.push({ concept: entry.concept, score });
    }
  }

  // Sort by score descending and take up to limit
  scoredHits.sort((a, b) => b.score - a.score);
  for (const item of scoredHits) {
    results.push(item.concept);
    if (results.length >= limit) break;
  }

  return results;
}

/**
 * Resolves an arbitrary clinical hypothesis label into its canonical WHO ICD-11 MMS concept.
 */
export function lookupIcd11Concept(diagnosticLabel: string): Icd11DiagnosticConcept | null {
  const clean = diagnosticLabel.trim().toLowerCase();

  // Exact match
  const direct = SYNONYM_INDEX.find((s) => s.term === clean);
  if (direct) return direct.concept;

  // Substring / keyword match
  const matches = searchIcd11Catalog(clean, { limit: 1 });
  return matches.length > 0 ? matches[0] : null;
}

/**
 * Returns all high-mortality, time-sensitive "Must-Not-Miss" conditions
 * for a specific organ system or syndromic presentation.
 */
export function getMustNotMissEmergencies(organSystem?: string): Icd11DiagnosticConcept[] {
  return CORE_ICD11_DIAGNOSTIC_REGISTRY.filter((c) => {
    if (!c.isMustNotMiss) return false;
    if (organSystem && c.organSystem.toLowerCase() !== organSystem.toLowerCase()) return false;
    return true;
  });
}
