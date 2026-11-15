import React, { useState, useMemo } from 'react';
import { useCase } from '../../../app/providers/CaseContext';
import { useDrawer } from '../../../app/providers/DrawerContext';
import { usePersona } from '../../../app/providers/PersonaContext';
import {
  GitBranch,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  XCircle,
  BookOpen,
  ArrowRight,
  ShieldAlert,
  Info,
  Layers,
  BrainCircuit,
  Sparkles,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
  Network,
  Printer,
  Stethoscope,
  RotateCcw,
  Plus,
  Filter,
  Check,
} from 'lucide-react';
import { CandidateHypothesis } from '../../../domain/hypothesis';
import { CanonicalFindingCategory } from '../../../domain/finding';
import { NexusAssessmentPanel } from '../../../components/intelligence/NexusAssessmentPanel';
import { computeHypothesisExplainability } from '../../../lib/intelligence/governance/explainability-engine';
import { KnowledgeGraphDrawer } from '../../../components/clinical/KnowledgeGraphDrawer';
import { InteractiveReasoningGraph } from '../../../components/clinical/InteractiveReasoningGraph';
import { AntiAnchoringPanel } from '../../../components/clinical/AntiAnchoringPanel';
import { exportCaseToPdf } from '../../cases/services/pdf-export-service';

export const ReasoningTab: React.FC = () => {
  const {
    activeCase,
    setActiveCaseSubTab,
    requestInvestigation,
    setActiveView,
    addBedsideFindingAndNarrowDifferential,
    resetDifferentialToBaseline,
  } = useCase();
  const { openEvidenceDrawer } = useDrawer();
  const { currentPersona } = usePersona();
  const [selectedHypothesisId, setSelectedHypothesisId] = useState<string>('hyp-1');
  const [showExplainability, setShowExplainability] = useState<boolean>(false);
  const [showKnowledgeGraph, setShowKnowledgeGraph] = useState<boolean>(false);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  // Clinician Differential Refinement Console state
  type BedsideCategory = 'EXAMINATION' | 'IMAGING' | 'LABORATORY' | 'SIGN';
  const [customFindingText, setCustomFindingText] = useState('');
  const [customCategory, setCustomCategory] = useState<BedsideCategory>('EXAMINATION');
  const [isSubmittingFinding, setIsSubmittingFinding] = useState(false);
  const [refinementNotice, setRefinementNotice] = useState<string | null>(null);

  const { hypotheses = [], findings = [], uncertainty = {
    overallState: 'REQUIRES REVIEW',
    dataCompleteness: 'Moderate',
    dataCompletenessReason: 'Initial data assessment pending.',
    evidenceConsistency: 'Moderate',
    evidenceConsistencyReason: 'Evaluating clinical presentations.',
    modelApplicability: 'High',
    modelApplicabilityReason: 'Standard clinical models active.',
    primaryReason: 'Initial intake phase.'
  }, informationGaps = [], ruledOutDifferentials = [] } = activeCase || {};
  const activeHypothesis = hypotheses.find((h) => h.id === selectedHypothesisId) || hypotheses[0] || null;

  const handleAddBedsideFinding = (findingText: string, category: BedsideCategory) => {
    if (!findingText.trim()) return;
    setIsSubmittingFinding(true);
    try {
      addBedsideFindingAndNarrowDifferential(findingText.trim(), category);
      setRefinementNotice(`Bedside finding recorded: "${findingText.trim()}". Guideline criteria re-evaluated.`);
      setCustomFindingText('');
      setTimeout(() => setRefinementNotice(null), 5000);
    } finally {
      setIsSubmittingFinding(false);
    }
  };

  const handleResetBaseline = () => {
    resetDifferentialToBaseline();
    setRefinementNotice('Differential hypotheses reset to initial intake presentation.');
    setTimeout(() => setRefinementNotice(null), 5000);
  };

  const BEDSIDE_PRESETS: Array<{ label: string; text: string; category: BedsideCategory; intent: 'confirm' | 'rule_out' }> = [
    {
      label: '+ US: 9mm Inflamed Appendix (Thick Wall)',
      text: 'Ultrasound abdomen: Dilated non-compressible appendix 9mm with mural thickening and periappendiceal fat stranding',
      category: 'IMAGING',
      intent: 'confirm',
    },
    {
      label: '- US: Appendix Normal Caliber <6mm',
      text: 'Ultrasound abdomen: Normal appendix visualized measuring 4.5mm, compressible, no fluid collection or periappendiceal inflammation',
      category: 'IMAGING',
      intent: 'rule_out',
    },
    {
      label: '- Malaria RDT: Negative (No Parasites)',
      text: 'Rapid Diagnostic Test (RDT) for Malaria: Negative for P. falciparum and pan-Plasmodium antigens. Blood smear confirms no malaria parasites seen.',
      category: 'LABORATORY',
      intent: 'rule_out',
    },
    {
      label: '+ Malaria RDT: Positive for P. falciparum',
      text: 'Rapid Diagnostic Test (RDT) for Malaria: POSITIVE for Plasmodium falciparum histidine-rich protein 2 (HRP2).',
      category: 'LABORATORY',
      intent: 'confirm',
    },
    {
      label: '+ McBurney Tenderness & Guarding',
      text: 'Physical exam: Marked tenderness at McBurney point with localized involuntary guarding and positive Rovsing sign.',
      category: 'EXAMINATION',
      intent: 'confirm',
    },
    {
      label: '- Abdomen Soft, Non-Tender, No Guarding',
      text: 'Physical exam: Abdomen soft, non-tender to deep palpation in all quadrants, active bowel sounds, no guarding or rebound tenderness.',
      category: 'EXAMINATION',
      intent: 'rule_out',
    },
    {
      label: '- Urinalysis: Normal / Nitrite & Leuk Neg',
      text: 'Urinalysis dipstick: Negative for nitrites, leukocyte esterase, protein, and blood. Microscopy shows <2 WBC/hpf.',
      category: 'LABORATORY',
      intent: 'rule_out',
    },
    {
      label: '+ Urinalysis: Positive Leukocytes & Nitrites',
      text: 'Urinalysis dipstick: Positive for leukocyte esterase (3+) and nitrites. Microscopy reveals >50 WBC/hpf and bacteriuria.',
      category: 'LABORATORY',
      intent: 'confirm',
    },
    {
      label: '- US: Normal Gallbladder & Bile Ducts',
      text: 'Ultrasound abdomen: Gallbladder thin-walled, no cholelithiasis, no pericholecystic fluid, common bile duct normal caliber (4mm).',
      category: 'IMAGING',
      intent: 'rule_out',
    },
  ];

  const explainability = useMemo(() => {
    if (!activeHypothesis) return null;
    return computeHypothesisExplainability(activeCase, activeHypothesis.id);
  }, [activeCase, activeHypothesis?.id]);

  const getFindingLabel = (id: string) => {
    return findings.find((f) => f.id === id)?.label || id;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 10px', marginBottom: '4px' }}>
            <span className="badge badge-nexus" style={{ whiteSpace: 'nowrap' }}>
              â¬¡ Nexus Clinical Intelligence Engine v2.5 (Production Live)
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Multi-hypothesis differential decomposition & human review
            </span>
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>
            Clinical Reasoning & Candidate Hypotheses
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <button
            onClick={() => exportCaseToPdf({ fullCase: activeCase, assessment: activeCase.nexusAssessment })}
            className="btn btn-sm"
            style={{
              border: '1px solid var(--border-medium)',
              background: 'var(--bg-surface)',
              color: 'var(--accent-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 600,
            }}
            title="Export complete case inputs and AI diagnostic assessment to PDF"
          >
            <Printer size={13} /> Export PDF Report
          </button>

          <button
            onClick={() => setActiveCaseSubTab('review')}
            className="btn btn-sm btn-primary"
            style={{ whiteSpace: 'nowrap' }}
          >
            Begin Clinician Review <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Phase 6F: Nexus Assessment & Adjudication Panel */}
      <NexusAssessmentPanel />

      {/* Clinician Differential Refinement Console · Interactive Hypothesis Narrowing */}
      <section
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--accent-subtle)',
          borderRadius: '8px',
          padding: '18px 20px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ display: 'inline-flex', padding: '6px', background: 'var(--accent-subtle)', borderRadius: '6px', color: 'var(--accent-primary)' }}>
                <Stethoscope size={18} />
              </span>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Clinician Differential Refinement Console
              </h3>
              <span className="badge badge-nexus" style={{ fontSize: '10px' }}>
                Interactive Refinement · No Black Box
              </span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '780px', lineHeight: 1.4 }}>
              Provide bedside exam findings, point-of-care ultrasound observations, or rapid lab results to dynamically narrow candidate hypotheses. The criteria suite re-evaluates in real-time, elevating confirmed conditions and formally refuting ruled-out diagnoses with explicit counter-evidence.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 8px',
                borderRadius: '4px',
                background: 'var(--success-subtle)',
                color: 'var(--status-success)',
                border: '1px solid var(--success-border)',
              }}
            >
              ✓ {hypotheses.length} Active Candidates
            </span>
            {ruledOutDifferentials.length > 0 && (
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '4px 8px',
                  borderRadius: '4px',
                  background: 'var(--danger-subtle)',
                  color: 'var(--status-danger)',
                  border: '1px solid var(--danger-border)',
                }}
              >
                ✕ {ruledOutDifferentials.length} Ruled Out
              </span>
            )}
            <button
              onClick={handleResetBaseline}
              className="btn btn-xs"
              style={{
                border: '1px solid var(--border-medium)',
                background: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '11px',
              }}
              title="Reset bedside observations and restore initial differential hypotheses"
            >
              <RotateCcw size={12} /> Reset to Baseline
            </button>
          </div>
        </div>

        {/* Refinement Notice Alert */}
        {refinementNotice && (
          <div
            style={{
              background: 'var(--accent-subtle)',
              border: '1px solid var(--accent-primary)',
              borderRadius: '6px',
              padding: '8px 12px',
              fontSize: '12px',
              color: 'var(--accent-primary)',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '12px',
            }}
          >
            <Check size={14} /> {refinementNotice}
          </div>
        )}

        {/* Quick Bedside Refinement Action Chips */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em', marginBottom: '8px' }}>
            Quick Bedside Findings & Test Results (Click to Apply & Re-Evaluate):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {BEDSIDE_PRESETS.map((preset, idx) => {
              const isConfirm = preset.intent === 'confirm';
              return (
                <button
                  key={idx}
                  onClick={() => handleAddBedsideFinding(preset.text, preset.category)}
                  disabled={isSubmittingFinding}
                  style={{
                    background: isConfirm ? 'var(--success-subtle)' : 'var(--danger-subtle)',
                    color: isConfirm ? 'var(--status-success)' : 'var(--status-danger)',
                    border: `1px solid ${isConfirm ? 'var(--success-border)' : 'var(--danger-border)'}`,
                    borderRadius: '20px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                    whiteSpace: 'nowrap',
                  }}
                  title={preset.text}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Bedside Finding Free-Text Input Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddBedsideFinding(customFindingText, customCategory);
          }}
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            flexWrap: 'wrap',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px',
            padding: '10px 12px',
          }}
        >
          <div style={{ flex: '1 1 280px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="text"
              value={customFindingText}
              onChange={(e) => setCustomFindingText(e.target.value)}
              placeholder="Enter custom bedside observation, POCUS note, or lab finding (e.g. 'Normal biliary tree on ultrasound', 'Malaria smear negative')..."
              style={{
                width: '100%',
                padding: '7px 10px',
                fontSize: '12px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-medium)',
                borderRadius: '4px',
                color: 'var(--text-primary)',
                outline: 'none',
              }}
            />
          </div>

          <select
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value as BedsideCategory)}
            style={{
              padding: '7px 10px',
              fontSize: '12px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-medium)',
              borderRadius: '4px',
              color: 'var(--text-primary)',
              cursor: 'pointer',
            }}
          >
            <option value="EXAMINATION">Physical Exam</option>
            <option value="IMAGING">Imaging / Ultrasound</option>
            <option value="LABORATORY">Laboratory / Rapid Test</option>
            <option value="SIGN">Clinical Sign</option>
          </select>

          <button
            type="submit"
            disabled={!customFindingText.trim() || isSubmittingFinding}
            className="btn btn-sm btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              whiteSpace: 'nowrap',
            }}
          >
            <Plus size={14} /> Submit Finding & Narrow Differential
          </button>
        </form>
      </section>

      {/* Candidate Hypotheses Cards Grid */}
      {hypotheses.length === 0 ? (
        <div
          style={{
            background: 'var(--bg-surface)',
            border: '1px dashed var(--border-medium)',
            borderRadius: '6px',
            padding: '36px 20px',
            textAlign: 'center',
          }}
        >
          <div style={{ display: 'inline-flex', padding: '10px', background: 'var(--bg-subtle)', borderRadius: '50%', color: 'var(--text-muted)', marginBottom: '12px' }}>
            <BrainCircuit size={26} />
          </div>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
            No Candidate Hypotheses Generated
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '440px', margin: '0 auto 16px', lineHeight: 1.5 }}>
            No candidate differential diagnoses have been established for this case yet. Ingest clinical documents or run the Nexus reasoning analysis above to generate hypotheses.
          </p>
          <button
            onClick={() => setActiveCaseSubTab('documents')}
            className="btn btn-sm btn-outline"
            style={{ fontSize: '12px' }}
          >
            Review Clinical Documents &rarr;
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
          {hypotheses.map((hyp, index) => {
            const isSelected = activeHypothesis ? hyp.id === activeHypothesis.id : false;
            const statusBg =
              hyp.status === 'Supported' ? 'var(--success-subtle)' : hyp.status === 'Uncertain' ? 'var(--warning-subtle)' : 'var(--danger-subtle)';
            const statusColor =
              hyp.status === 'Supported' ? 'var(--status-success)' : hyp.status === 'Uncertain' ? 'var(--status-warning)' : 'var(--status-danger)';
            const statusBorder =
              hyp.status === 'Supported' ? 'var(--success-border)' : hyp.status === 'Uncertain' ? 'var(--warning-border)' : 'var(--danger-border)';

            let guidelineBadge = 'Accredited Guideline';
            if (hyp.statusDetail.includes('WSES')) guidelineBadge = 'WSES Jerusalem Guidelines 2020';
            else if (hyp.statusDetail.includes('WHO Malaria')) guidelineBadge = 'WHO Malaria Guidelines 2023';
            else if (hyp.statusDetail.includes('NICE')) guidelineBadge = 'NICE CG84 Guidelines';
            else if (hyp.statusDetail.includes('Tokyo')) guidelineBadge = 'Tokyo Guidelines TG18';
            else if (hyp.statusDetail.includes('EAU') || hyp.statusDetail.includes('IDSA')) guidelineBadge = 'EAU/IDSA Guidelines 2024';
            else if (hyp.statusDetail.includes('Sepsis-3')) guidelineBadge = 'Sepsis-3 Consensus';
            else if (hyp.statusDetail.includes('ATS')) guidelineBadge = 'IDSA/ATS CAP Guidelines';

            return (
              <div
                key={hyp.id}
                onClick={() => setSelectedHypothesisId(hyp.id)}
                style={{
                  background: isSelected ? 'var(--bg-surface)' : 'var(--bg-subtle)',
                  border: `2px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                  borderRadius: '8px',
                  padding: '16px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  transition: 'all 0.15s ease',
                  boxShadow: isSelected ? 'var(--shadow-md)' : 'none',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                      HYPOTHESIS 0{index + 1}
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        background: statusBg,
                        color: statusColor,
                        border: `1px solid ${statusBorder}`,
                        padding: '2px 6px',
                        borderRadius: '4px',
                      }}
                    >
                      â— {hyp.status}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px', lineHeight: 1.3 }}>
                    {hyp.title}
                  </h3>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '8px' }}>
                    <BookOpen size={12} style={{ color: 'var(--accent-primary)' }} />
                    <span
                      style={{
                        fontSize: '10px',
                        fontFamily: 'var(--font-mono)',
                        color: 'var(--accent-primary)',
                        background: 'var(--accent-subtle)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontWeight: 600,
                      }}
                    >
                      {guidelineBadge}
                    </span>
                  </div>

                  <div
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '4px',
                      padding: '8px 10px',
                      marginBottom: '8px',
                    }}
                  >
                    <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.04em', marginBottom: '3px' }}>
                      Grounding Rationale:
                    </div>
                    <p style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.4, margin: 0 }}>
                      {hyp.nexusAssessment || hyp.statusDetail}
                    </p>
                  </div>

                  {hyp.supportingFindingIds.length > 0 && (
                    <div style={{ marginBottom: '6px' }}>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>
                        Verified Supporting Findings ({hyp.supportingFindingIds.length}):
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {hyp.supportingFindingIds.slice(0, 3).map((fndId) => (
                          <span
                            key={fndId}
                            style={{
                              fontSize: '10px',
                              background: 'var(--success-subtle)',
                              color: 'var(--status-success)',
                              border: '1px solid var(--success-border)',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              whiteSpace: 'nowrap',
                            }}
                            title={getFindingLabel(fndId)}
                          >
                            ✓ {getFindingLabel(fndId).slice(0, 26)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '11px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span>✓ {hyp.supportingFindingIds.length} sup</span>
                  <span>! {hyp.contradictingFindingIds.length} con</span>
                  <span style={{ color: hyp.informationGapIds.length > 0 ? 'var(--status-warning)' : 'inherit' }}>
                    ? {hyp.informationGapIds.length} gap{hyp.informationGapIds.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ruled Out / Refuted Candidate Differentials Section */}
      {ruledOutDifferentials.length > 0 && (
        <section
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--danger-border)',
            borderRadius: '8px',
            padding: '18px 20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-flex', padding: '4px', background: 'var(--danger-subtle)', borderRadius: '4px', color: 'var(--status-danger)' }}>
                  <XCircle size={16} />
                </span>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--status-danger)' }}>
                  Ruled Out / Refuted Differentials ({ruledOutDifferentials.length})
                </h3>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Candidate diagnoses formally eliminated based on verified negative diagnostic investigations and guideline-stipulated counter-evidence.
              </p>
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                background: 'var(--danger-subtle)',
                color: 'var(--status-danger)',
                border: '1px solid var(--danger-border)',
                padding: '3px 8px',
                borderRadius: '4px',
                textTransform: 'uppercase',
              }}
            >
              Excluded by Counter-Evidence
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '12px' }}>
            {ruledOutDifferentials.map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        textDecoration: 'line-through',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {item.title}
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        background: 'var(--danger-subtle)',
                        color: 'var(--status-danger)',
                        border: '1px solid var(--danger-border)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        textTransform: 'uppercase',
                      }}
                    >
                      RULED OUT
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Refutation Reason: </strong>
                    {item.refutationReason}
                  </div>
                </div>

                <div
                  style={{
                    borderTop: '1px solid var(--border-subtle)',
                    paddingTop: '6px',
                    fontSize: '10px',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-muted)',
                  }}
                >
                  Governing Guideline: {item.governingGuideline}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Phase 13/23: Interactive Closed-Loop Visual Reasoning DAG & XAI */}
      {activeHypothesis && (
        <InteractiveReasoningGraph
          caseData={activeCase}
          activeHypothesis={activeHypothesis}
          onSelectHypothesis={setSelectedHypothesisId}
          onRequestInvestigation={(testName) => {
            const isImaging = /ct\b|x-ray|mri|echo|ultrasound|pocus|scan|radiograph/i.test(testName);
            requestInvestigation(
              testName,
              isImaging ? 'Imaging' : 'Laboratory',
              'Urgent',
              `Targeted diagnostic confirmation for ${activeHypothesis.title}`
            );
          }}
        />
      )}

      {/* Pillar 2: "Devil's Advocate" Anti-Anchoring & Lethal Mimic Exclusion Gate */}
      {activeHypothesis && (
        <AntiAnchoringPanel
          caseId={activeCase.overview?.id || 'CASE-CURRENT'}
          primaryHypothesisTitle={activeHypothesis.title}
          chiefComplaint={activeCase.chiefComplaint || 'Acute clinical evaluation'}
          findings={findings.map((f) => f.label || f.id)}
          vitals={Object.fromEntries(
            (activeCase.vitalSigns || []).map((v) => [v.parameter, parseFloat(v.value) || 0])
          )}
          existingOrders={(activeCase.investigations || []).map((inv) => inv.testName || inv.id)}
          onRequestExclusionTest={(testName, mimicName) => {
            const isImaging = /ct\b|x-ray|mri|echo|ultrasound|pocus|scan|radiograph/i.test(testName);
            requestInvestigation(
              testName,
              isImaging ? 'Imaging' : 'Laboratory',
              'Stat',
              `Must-Not-Miss lethal mimic exclusion protocol for ${mimicName}`
            );
          }}
        />
      )}

      {/* Selected Hypothesis In-Depth Clinical Decomposition */}
      {activeHypothesis && (
        <section
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '6px',
            padding: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                Detailed Decomposition
              </span>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                {activeHypothesis.title}
              </h3>
            </div>
            <span className="badge badge-neutral">
              Status: {activeHypothesis.status}
            </span>
          </div>

          {/* Nexus Clinical Assessment Text */}
          <div
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-medium)',
              borderLeft: '4px solid var(--accent-primary)',
              borderRadius: '4px',
              padding: '14px',
              fontSize: '13px',
              color: 'var(--text-primary)',
              lineHeight: 1.6,
              marginBottom: '20px',
            }}
          >
            <strong style={{ color: 'var(--text-primary)', display: 'block', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '4px' }}>
              Nexus Assessment
            </strong>
            {activeHypothesis.nexusAssessment}
          </div>

          {/* Section 20: Evidence Balance / Contradiction View */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em', marginBottom: '10px' }}>
              Evidence Balance & Contradiction Analysis
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
              {/* Supporting Column */}
              <div
                style={{
                  background: 'var(--success-subtle)',
                  border: '1px solid var(--success-border)',
                  borderRadius: '6px',
                  padding: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-success)', fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', marginBottom: '10px' }}>
                  <CheckCircle2 size={15} /> Supporting Findings ({activeHypothesis.supportingFindingIds.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activeHypothesis.supportingFindingIds.map((id) => (
                    <div
                      key={id}
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--success-subtle)',
                        padding: '8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        color: 'var(--status-success)',
                        lineHeight: 1.3,
                      }}
                    >
                      âœ“ {getFindingLabel(id)}
                    </div>
                  ))}
                </div>
              </div>

              {/* Contradicting Column */}
              <div
                style={{
                  background: 'var(--danger-subtle)',
                  border: '1px solid var(--danger-border)',
                  borderRadius: '6px',
                  padding: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-danger)', fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', marginBottom: '10px' }}>
                  <AlertTriangle size={15} /> Contradicting / Atypical ({activeHypothesis.contradictingFindingIds.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {activeHypothesis.contradictingFindingIds.length === 0 ? (
                    <div style={{ fontSize: '12px', color: 'var(--status-danger)', fontStyle: 'italic' }}>
                      No contradicting findings observed.
                    </div>
                  ) : (
                    activeHypothesis.contradictingFindingIds.map((id) => (
                      <div
                        key={id}
                        style={{
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--danger-subtle)',
                          padding: '8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          color: 'var(--status-danger)',
                          lineHeight: 1.3,
                        }}
                      >
                        ! {getFindingLabel(id)}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Unresolved / Missing Gaps Column */}
              <div
                style={{
                  background: 'var(--warning-subtle)',
                  border: '1px solid var(--warning-border)',
                  borderRadius: '6px',
                  padding: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--status-warning)', fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', marginBottom: '10px' }}>
                  <HelpCircle size={15} /> Unresolved Information Gaps
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {informationGaps.map((gap) => (
                    <div
                      key={gap.id}
                      style={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--warning-subtle)',
                        padding: '8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                      }}
                    >
                      <div style={{ fontWeight: 600, color: 'var(--status-warning)' }}>? {gap.testName}</div>
                      <div style={{ fontSize: '11px', color: 'var(--status-warning)', marginTop: '2px' }}>
                        Status: {gap.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Phase 11: Point-of-Care Feature Attribution & Sensitivity Simulation */}
            <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <button
                  onClick={() => setShowExplainability(!showExplainability)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--accent-primary)',
                  }}
                >
                  <BrainCircuit size={15} />
                  <span>{showExplainability ? 'Hide Feature Attribution & Explainability' : 'Show Feature Attribution & Explainability Weights'}</span>
                  {showExplainability ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  Likelihood: {explainability?.qualitativeLikelihood || activeHypothesis.statusDetail || activeHypothesis.status}
                </span>
              </div>

              {showExplainability && explainability && (
                <div style={{ marginTop: '14px', background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', borderRadius: '6px', padding: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Sparkles size={14} style={{ color: 'var(--accent-primary)' }} />
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        Shapley-Proxy Clinical Feature Attribution
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        onClick={() => setShowKnowledgeGraph(true)}
                        className="btn btn-xs btn-outline"
                        style={{ fontSize: '11px', padding: '2px 8px', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-primary)', borderColor: 'var(--border-medium)', background: 'var(--accent-subtle)' }}
                      >
                        <Network size={12} /> Knowledge Graph &rarr;
                      </button>
                      <button
                        onClick={() => setActiveView('ai-governance')}
                        className="btn btn-xs btn-outline"
                        style={{ fontSize: '11px', padding: '2px 8px' }}
                      >
                        AI Governance Console &rarr;
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px', marginBottom: '14px' }}>
                    {explainability.attributions?.slice(0, 4).map((attr) => {
                      const isPos = attr.direction === 'POSITIVE_SUPPORT';
                      return (
                        <div
                          key={attr.findingId}
                          style={{
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '4px',
                            padding: '8px 10px',
                            fontSize: '11px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }} title={attr.findingLabel}>
                              {attr.findingLabel}
                            </span>
                            <span
                              style={{
                                fontWeight: 700,
                                fontFamily: 'var(--font-mono)',
                                color: isPos ? 'var(--status-success)' : 'var(--status-danger)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '2px',
                              }}
                            >
                              {isPos ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                              {attr.attributionPercentage}%
                            </span>
                          </div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '10px', lineHeight: 1.3 }}>
                            {attr.counterfactualImpact}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {explainability.counterfactuals && explainability.counterfactuals.length > 0 && (
                    <div style={{ background: 'var(--accent-subtle)', border: '1px solid var(--border-medium)', borderRadius: '4px', padding: '10px 12px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--accent-primary)', marginBottom: '4px' }}>
                        Counterfactual Sensitivity Simulation
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--accent-primary)', lineHeight: 1.4 }}>
                        <strong>{explainability.counterfactuals[0].findingModified}: </strong>
                        {explainability.counterfactuals[0].predictedHypothesisRankShift}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--accent-primary)', marginTop: '4px', fontStyle: 'italic' }}>
                        {explainability.counterfactuals[0].clinicalRationale}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Section 21 & Expert Correction #5: Multi-Dimensional Qualitative Uncertainty */}
      <section
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '6px',
          padding: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div>
            <h3 style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>
              Qualitative Uncertainty Assessment
            </h3>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Transparent clinical confidence dimensions (Zero arbitrary percentage meters)
            </div>
          </div>
          <span className="badge badge-review">
            {uncertainty.overallState}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '14px' }}>
          {/* Data Completeness */}
          <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', padding: '12px', borderRadius: '6px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Data Completeness
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: '4px 0' }}>
              {uncertainty.dataCompleteness}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {uncertainty.dataCompletenessReason}
            </div>
          </div>

          {/* Evidence Consistency */}
          <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', padding: '12px', borderRadius: '6px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Evidence Consistency
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--status-warning)', margin: '4px 0' }}>
              {uncertainty.evidenceConsistency}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {uncertainty.evidenceConsistencyReason}
            </div>
          </div>

          {/* Model Applicability */}
          <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', padding: '12px', borderRadius: '6px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
              Model Applicability
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--status-danger)', margin: '4px 0' }}>
              {uncertainty.modelApplicability}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {uncertainty.modelApplicabilityReason}
            </div>
          </div>
        </div>

        <div
          style={{
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border-medium)',
            borderRadius: '4px',
            padding: '10px 14px',
            fontSize: '12px',
            color: 'var(--text-secondary)',
          }}
        >
          <strong>Primary clinical rationale: </strong>
          {uncertainty.primaryReason}
        </div>
      </section>

      {/* Section 22: High-Priority Information Gap Action */}
      {informationGaps && informationGaps.length > 0 && informationGaps[0] && (
        <section
          style={{
            background: 'var(--warning-subtle)',
            border: '1px solid var(--warning-border)',
            borderRadius: '6px',
            padding: '18px 20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--status-warning)', letterSpacing: '0.06em' }}>
                High-Priority Information Gap Detected
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--status-warning)', marginTop: '2px' }}>
                {informationGaps[0].testName}
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--status-warning)', marginTop: '4px', maxWidth: '720px', lineHeight: 1.5 }}>
                {informationGaps[0].whyItMatters}
              </p>
              </div>
          </div>
        </section>
      )}

      {/* Phase 13: Clinical Knowledge Graph Visual Explorer Drawer */}
      <KnowledgeGraphDrawer
        isOpen={showKnowledgeGraph}
        onClose={() => setShowKnowledgeGraph(false)}
      />
    </div>
  );
};

