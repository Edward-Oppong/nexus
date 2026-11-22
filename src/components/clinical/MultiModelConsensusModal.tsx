// ============================================================
// src/components/clinical/MultiModelConsensusModal.tsx
// UI Component: Multi-Model Frontier Consensus Arena
// Displays side-by-side comparison across Google Gemini, Groq,
// OpenAI, and Autonomous engines, identifying consensus and divergence.
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Sparkles,
  RefreshCw,
  X,
  Layers,
  Activity,
  ArrowRight,
} from 'lucide-react';
import { MultiModelConsensusEngine, MultiModelConsensusReport } from '../../lib/intelligence/services/multi-model-consensus';
import { ReasoningInput } from '../../lib/intelligence/reasoning-provider';

interface MultiModelConsensusModalProps {
  isOpen: boolean;
  onClose: () => void;
  caseData: any;
}

export const MultiModelConsensusModal: React.FC<MultiModelConsensusModalProps> = ({
  isOpen,
  onClose,
  caseData,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [report, setReport] = useState<MultiModelConsensusReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchConsensus = async () => {
    if (!caseData) return;
    setLoading(true);
    setError(null);

    const input: ReasoningInput = {
      caseId: caseData.overview?.id || 'CASE-CONSENSUS',
      clinicalSummary: `${caseData.chiefComplaint || ''} | ${caseData.historyOfPresentIllness || ''}`,
      verifiedFindings: (caseData.findings || []).map((f: any) => ({
        id: f.id,
        label: f.label || f.id,
        category: f.category || 'SYMPTOM',
        provenanceType: f.provenance?.provenanceType || 'CLINICIAN_ENTRY',
        verificationStatus: f.provenance?.verificationStatus || 'VERIFIED',
      })),
      investigationResults: (caseData.investigations || []).map((inv: any) => ({
        id: inv.id,
        testName: inv.testName,
        value: inv.result || 'Pending',
        status: inv.status,
        interpretation: 'Standard',
      })),
      existingHypotheses: [],
      retrievedEvidence: [],
      safetyContext: [],
      informationGaps: [],
      scope: {
        purpose: 'Frontier Multi-Model Consensus Deliberation',
        allowedOutputs: ['differentialDiagnosis', 'summary', 'limitations'],
        prohibitedOutputs: [],
      },
    };

    try {
      const res = await MultiModelConsensusEngine.evaluateConsensus(input);
      setReport(res);
    } catch (err: any) {
      setError(err.message || 'Failed to evaluate multi-model consensus.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchConsensus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.75)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '20px',
      }}
    >
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-medium)',
          borderRadius: '12px',
          width: '100%',
          maxWidth: '920px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-xl)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ display: 'inline-flex', padding: '8px', background: 'var(--accent-subtle)', borderRadius: '8px', color: 'var(--accent-primary)' }}>
              <BrainCircuit size={20} />
            </span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  Multi-Model Frontier Consensus & Deliberation Arena
                </h3>
                <span className="badge badge-nexus" style={{ fontSize: '10px' }}>
                  Gemini · Groq · OpenAI · Deterministic
                </span>
              </div>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                Cross-evaluates leading frontier AI models in parallel to prevent single-model bias, calculate diagnostic consensus, and catch atypical divergence points.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '6px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', background: 'var(--bg-subtle)' }}>
          {loading ? (
            <div style={{ padding: '60px 20px', textAlign: 'center' }}>
              <RefreshCw size={28} className="animate-spin" color="var(--accent-primary)" style={{ margin: '0 auto 12px' }} />
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Querying Frontier Reasoning Engines in Parallel...
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Synthesizing diagnostic consensus across Google Gemini, Groq Llama-3.3, and OpenAI GPT-4o.
              </div>
            </div>
          ) : error ? (
            <div style={{ padding: '30px', background: 'var(--danger-subtle)', border: '1px solid var(--danger-border)', borderRadius: '8px', color: 'var(--status-danger)' }}>
              <AlertTriangle size={20} style={{ marginBottom: '8px' }} />
              <div style={{ fontWeight: 600 }}>Multi-Model Evaluation Error</div>
              <div style={{ fontSize: '12px', marginTop: '4px' }}>{error}</div>
            </div>
          ) : report ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Top Banner: Consensus Status */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: `1px solid ${
                    report.consensusStatus === 'HIGH_CONSENSUS'
                      ? 'var(--success-border)'
                      : report.consensusStatus === 'MODERATE_CONCORDANCE'
                      ? 'var(--accent-subtle)'
                      : 'var(--warning-border)'
                  }`,
                  borderRadius: '8px',
                  padding: '16px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '12px',
                        background:
                          report.consensusStatus === 'HIGH_CONSENSUS'
                            ? 'var(--success-subtle)'
                            : report.consensusStatus === 'MODERATE_CONCORDANCE'
                            ? 'var(--accent-subtle)'
                            : 'var(--warning-subtle)',
                        color:
                          report.consensusStatus === 'HIGH_CONSENSUS'
                            ? 'var(--status-success)'
                            : report.consensusStatus === 'MODERATE_CONCORDANCE'
                            ? 'var(--accent-text)'
                            : 'var(--status-warning)',
                      }}
                    >
                      {report.consensusStatus === 'HIGH_CONSENSUS'
                        ? '✓ HIGH FRONTIER CONSENSUS'
                        : report.consensusStatus === 'MODERATE_CONCORDANCE'
                        ? '⚡ MODERATE CONCORDANCE'
                        : '! DIAGNOSTIC DIVERGENCE'}
                    </span>
                    <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>
                      Consensus Leading Diagnosis: "{report.consensusPrimaryDiagnosis}"
                    </strong>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {report.primaryDiagnosisConsensusRate}% of evaluated AI models agree on this primary syndrome.
                  </div>
                </div>

                <button
                  onClick={fetchConsensus}
                  className="btn btn-xs btn-outline"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}
                >
                  <RefreshCw size={11} /> Re-Run Consensus
                </button>
              </div>

              {/* Models Latency & Status Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                {report.modelsEvaluated.map((m) => (
                  <div
                    key={m.providerId}
                    style={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '6px',
                      padding: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>{m.providerName}</strong>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: m.output ? 'var(--status-success)' : 'var(--status-danger)',
                        }}
                      >
                        {m.output ? '✓ LIVE' : 'ERROR'}
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Latency: {m.latencyMs}ms · Top: {m.output?.hypotheses[0]?.label || 'None'}
                    </div>
                  </div>
                ))}
              </div>

              {/* Consolidated Differential Ranking Table */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-medium)', borderRadius: '8px', padding: '16px' }}>
                <h4 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '10px' }}>
                  Consolidated Differential Diagnosis (Ranked by Multi-Model Support):
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {report.consolidatedDifferential.map((diff, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '10px 12px',
                        background: 'var(--bg-subtle)',
                        borderRadius: '6px',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div style={{ flex: '1 1 300px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                            #{idx + 1}
                          </span>
                          <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{diff.condition}</strong>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              background: diff.status === 'Supported' ? 'var(--success-subtle)' : 'var(--warning-subtle)',
                              color: diff.status === 'Supported' ? 'var(--status-success)' : 'var(--status-warning)',
                            }}
                          >
                            {diff.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                          {diff.compositeRationale}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {diff.supportingModels.map((modelName, i) => (
                          <span key={i} className="badge badge-nexus" style={{ fontSize: '9px' }}>
                            {modelName.split(' ')[0]}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Diagnostic Divergence Alert Box (if any) */}
              {report.divergencePoints.length > 0 && (
                <div style={{ background: 'var(--warning-subtle)', border: '1px solid var(--warning-border)', borderRadius: '8px', padding: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <AlertTriangle size={15} color="var(--status-warning)" />
                    <strong style={{ fontSize: '12px', color: 'var(--status-warning)' }}>
                      Diagnostic Divergence Points ({report.divergencePoints.length} Single-Model Advocates Detected):
                    </strong>
                  </div>
                  <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: '0 0 8px 0' }}>
                    These candidate conditions were surfaced by only one model. Review to ensure rare mimics or secondary complications are not overlooked:
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {report.divergencePoints.map((dp, idx) => (
                      <div key={idx} style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                        • <strong>{dp.condition}</strong>: {dp.clinicalSignificance}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-surface)',
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Consensus Arena eliminates vendor lock-in and protects against single-model hallucinations.
          </div>

          <button onClick={onClose} className="btn btn-sm btn-primary">
            Close Deliberation Arena
          </button>
        </div>
      </div>
    </div>
  );
};
