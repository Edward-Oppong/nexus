// ============================================================
// src/components/clinical/AntiAnchoringPanel.tsx
// Pillar 2 UI: "Devil's Advocate" Anti-Anchoring & Lethal Mimic Gate
// Surfaces counter-arguments against premature diagnostic closure,
// tracks high-acuity Must-Not-Miss mimics, and embeds legal governance.
// ============================================================

import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  HelpCircle,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileCheck,
  Scale,
  Sparkles,
} from 'lucide-react';
import { AntiAnchoringEngine, AntiAnchoringAuditReport, MustNotMissCondition } from '../../lib/intelligence/anti-anchoring-engine';

interface AntiAnchoringPanelProps {
  caseId: string;
  primaryHypothesisTitle: string;
  chiefComplaint: string;
  findings: string[];
  vitals?: Record<string, number>;
  existingOrders?: string[];
  onRequestExclusionTest?: (testName: string, mimicName: string) => void;
}

export const AntiAnchoringPanel: React.FC<AntiAnchoringPanelProps> = ({
  caseId,
  primaryHypothesisTitle,
  chiefComplaint,
  findings,
  vitals = {},
  existingOrders = [],
  onRequestExclusionTest,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [showLegalDetails, setShowLegalDetails] = useState<boolean>(false);

  const report: AntiAnchoringAuditReport = React.useMemo(() => {
    return AntiAnchoringEngine.generateAuditReport(
      caseId,
      primaryHypothesisTitle,
      chiefComplaint,
      findings,
      vitals,
      existingOrders,
      'Attending Clinician'
    );
  }, [caseId, primaryHypothesisTitle, chiefComplaint, findings, vitals, existingOrders]);

  const { anchoringChallenge, mustNotMissMimics, unaddressedHighRiskMimicsCount, gatePassed } = report;

  return (
    <div
      style={{
        background: 'var(--bg-surface)',
        border: `1px solid ${unaddressedHighRiskMimicsCount > 0 ? 'var(--warning-border)' : 'var(--border-subtle)'}`,
        borderRadius: '8px',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden',
      }}
    >
      {/* Header Strip */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 18px',
          background: unaddressedHighRiskMimicsCount > 0 ? 'var(--warning-subtle)' : 'var(--bg-subtle)',
          borderBottom: isExpanded ? '1px solid var(--border-subtle)' : 'none',
          cursor: 'pointer',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              display: 'inline-flex',
              padding: '6px',
              borderRadius: '6px',
              background: unaddressedHighRiskMimicsCount > 0 ? 'var(--warning-border)' : 'var(--accent-subtle)',
              color: unaddressedHighRiskMimicsCount > 0 ? 'var(--status-warning)' : 'var(--accent-primary)',
            }}
          >
            <ShieldAlert size={18} />
          </span>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Anti-Anchoring Safeguard & "Devil's Advocate"
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  padding: '2px 7px',
                  borderRadius: '12px',
                  background:
                    anchoringChallenge.anchoringRiskLevel === 'HIGH'
                      ? 'var(--danger-subtle)'
                      : anchoringChallenge.anchoringRiskLevel === 'MODERATE'
                      ? 'var(--warning-subtle)'
                      : 'var(--success-subtle)',
                  color:
                    anchoringChallenge.anchoringRiskLevel === 'HIGH'
                      ? 'var(--status-danger)'
                      : anchoringChallenge.anchoringRiskLevel === 'MODERATE'
                      ? 'var(--status-warning)'
                      : 'var(--status-success)',
                  border: `1px solid ${
                    anchoringChallenge.anchoringRiskLevel === 'HIGH'
                      ? 'var(--danger-border)'
                      : anchoringChallenge.anchoringRiskLevel === 'MODERATE'
                      ? 'var(--warning-border)'
                      : 'var(--success-border)'
                  }`,
                }}
              >
                {anchoringChallenge.anchoringRiskLevel} Anchoring Risk
              </span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              EU MDR MDCG 2020-1 Human Oversight · Active Challenge against Premature Diagnostic Closure
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {unaddressedHighRiskMimicsCount > 0 ? (
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--status-warning)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <AlertTriangle size={13} /> {unaddressedHighRiskMimicsCount} Unaddressed Lethal Mimic(s)
            </span>
          ) : (
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--status-success)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <CheckCircle2 size={13} /> Lethal Mimics Addressed
            </span>
          )}
          {isExpanded ? <ChevronUp size={16} color="var(--text-muted)" /> : <ChevronDown size={16} color="var(--text-muted)" />}
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Devil's Advocate Challenge Box */}
          <div
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-medium)',
              borderRadius: '6px',
              padding: '12px 14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <Sparkles size={14} color="var(--accent-primary)" />
              <strong style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                Devil's Advocate Prompt: Why could this NOT be {primaryHypothesisTitle}?
              </strong>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4, margin: '0 0 8px 0' }}>
              {anchoringChallenge.devilsAdvocatePrompt}
            </p>

            {anchoringChallenge.counterArguments.length > 0 && (
              <div style={{ marginTop: '6px' }}>
                <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>
                  Contradictory Considerations & Atypical Features:
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {anchoringChallenge.counterArguments.map((arg, idx) => (
                    <li key={idx} style={{ marginBottom: '3px' }}>{arg}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Must-Not-Miss Mimics Checklist */}
          {mustNotMissMimics.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  High-Acuity "Must-Not-Miss" Exclusion Gate ({mustNotMissMimics.length} Triggered)
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Rule-out required prior to definitive discharge
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {mustNotMissMimics.map((mimic) => {
                  const isRuledOut = mimic.exclusionStatus === 'RULED_OUT';
                  const isPending = mimic.exclusionStatus === 'PENDING_WORKUP';

                  return (
                    <div
                      key={mimic.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        background: 'var(--bg-surface)',
                        border: `1px solid ${
                          isRuledOut
                            ? 'var(--success-border)'
                            : isPending
                            ? 'var(--accent-subtle)'
                            : 'var(--warning-border)'
                        }`,
                        borderRadius: '6px',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div style={{ flex: '1 1 300px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{mimic.name}</strong>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)' }}>
                            ICD-11: {mimic.icd11Code}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          <span style={{ color: 'var(--status-danger)', fontWeight: 600 }}>Risk:</span> {mimic.catastrophicRisk}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            background: isRuledOut
                              ? 'var(--success-subtle)'
                              : isPending
                              ? 'var(--accent-subtle)'
                              : 'var(--warning-subtle)',
                            color: isRuledOut
                              ? 'var(--status-success)'
                              : isPending
                              ? 'var(--accent-text)'
                              : 'var(--status-warning)',
                          }}
                        >
                          {isRuledOut ? '✓ RULED OUT' : isPending ? '⏳ WORKUP ACTIVE' : '! UNADDRESSED'}
                        </span>

                        {!isRuledOut && onRequestExclusionTest && (
                          <button
                            onClick={() => onRequestExclusionTest(mimic.keyExclusionTests[0], mimic.name)}
                            className="btn btn-xs btn-outline"
                            style={{ fontSize: '11px', whiteSpace: 'nowrap' }}
                            title={`Order ${mimic.keyExclusionTests[0]} to safely exclude ${mimic.name}`}
                          >
                            Order {mimic.keyExclusionTests[0]} &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Legal Affirmation Disclosure Toggle */}
          <div style={{ paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
            <button
              onClick={() => setShowLegalDetails(!showLegalDetails)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '11px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: 0,
              }}
            >
              <Scale size={12} />
              {showLegalDetails ? 'Hide Legal Decision Governance Stamp' : 'View Non-Device CDS Legal Governance Stamp & Provenance'}
            </button>

            {showLegalDetails && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '10px 12px',
                  background: 'var(--bg-subtle)',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                  lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {report.legalAffirmationStatement}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
