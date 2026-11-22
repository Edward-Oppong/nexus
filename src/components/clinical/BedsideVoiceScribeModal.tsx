// ============================================================
// src/components/clinical/BedsideVoiceScribeModal.tsx
// UI Component: Ambient Bedside Voice-to-SOAP Scribe
// Displays live audio waveform, streaming transcription,
// real-time medical entity chips, and instant SOAP progress note export.
// ============================================================

import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Copy,
  Check,
  Download,
  X,
  Sparkles,
  Zap,
  Volume2,
  FileText,
  AlertCircle,
  Play,
} from 'lucide-react';
import { BedsideVoiceScribe, ScribeSessionState } from '../../lib/voice/bedside-voice-scribe';
import { GeneratedSoapNote } from '../../lib/interoperability/clinical-note-generator';

interface BedsideVoiceScribeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertToChart?: (transcriptText: string, soapNote: GeneratedSoapNote | null) => void;
  patientName?: string;
  mrn?: string;
}

export const BedsideVoiceScribeModal: React.FC<BedsideVoiceScribeModalProps> = ({
  isOpen,
  onClose,
  onInsertToChart,
  patientName = 'Bedside Patient',
  mrn = 'MRN-AUTO',
}) => {
  const [scribeState, setScribeState] = useState<ScribeSessionState>({
    isRecording: false,
    transcript: '',
    interimTranscript: '',
    sanitizedResult: null,
    generatedSoapNote: null,
    error: null,
  });

  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'live' | 'soap'>('live');
  const scribeRef = useRef<BedsideVoiceScribe | null>(null);

  useEffect(() => {
    if (isOpen) {
      scribeRef.current = new BedsideVoiceScribe((newState) => {
        setScribeState(newState);
      });
    } else {
      if (scribeRef.current) {
        scribeRef.current.stopRecording();
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleRecord = () => {
    if (!scribeRef.current) return;
    if (scribeState.isRecording) {
      scribeRef.current.stopRecording();
    } else {
      scribeRef.current.startRecording();
    }
  };

  const handleDemoFill = () => {
    if (!scribeRef.current) return;
    const demoSpeech =
      '58-year-old male presents with severe crushing substernal chest pressure radiating to the left arm and jaw x 3 hours, associated with diaphoresis and shortness of breath. Denies fever, vomiting, or hemoptysis. BP 142/88, heart rate 102, respiratory rate 22, SpO2 93 percent on room air. Known history of hypertension and diabetes.';
    scribeRef.current.injectText(demoSpeech);
  };

  const handleCopy = () => {
    const textToCopy =
      activeTab === 'soap' && scribeState.generatedSoapNote
        ? scribeState.generatedSoapNote.fullMarkdown
        : scribeState.transcript;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleInsert = () => {
    if (onInsertToChart) {
      onInsertToChart(
        scribeState.sanitizedResult?.expandedText || scribeState.transcript,
        scribeState.generatedSoapNote
      );
    }
    onClose();
  };

  const isWebSpeechSupported = scribeRef.current?.isSupported() ?? false;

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
          maxWidth: '840px',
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
            <span
              style={{
                display: 'inline-flex',
                padding: '8px',
                borderRadius: '8px',
                background: scribeState.isRecording ? 'var(--danger-subtle)' : 'var(--accent-subtle)',
                color: scribeState.isRecording ? 'var(--status-danger)' : 'var(--accent-primary)',
                animation: scribeState.isRecording ? 'pulse 1.5s infinite' : 'none',
              }}
            >
              <Mic size={20} />
            </span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                  Ambient Bedside Voice-to-SOAP Scribe
                </h3>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: scribeState.isRecording ? 'var(--danger-subtle)' : 'var(--bg-surface)',
                    color: scribeState.isRecording ? 'var(--status-danger)' : 'var(--text-muted)',
                    border: `1px solid ${scribeState.isRecording ? 'var(--danger-border)' : 'var(--border-subtle)'}`,
                  }}
                >
                  {scribeState.isRecording ? '● LIVE RECORDING' : 'READY TO RECORD'}
                </span>
              </div>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '2px 0 0 0' }}>
                Talk naturally at bedside. Nexus scrubs slang, maps negations, extracts vitals, and builds your progress note.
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

        {/* Tab Switcher */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', padding: '0 20px', background: 'var(--bg-surface)' }}>
          <button
            onClick={() => setActiveTab('live')}
            style={{
              padding: '10px 14px',
              border: 'none',
              borderBottom: activeTab === 'live' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              background: 'none',
              color: activeTab === 'live' ? 'var(--accent-primary)' : 'var(--text-muted)',
              fontWeight: 600,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Volume2 size={14} /> Live Stream & Entities
          </button>
          <button
            onClick={() => setActiveTab('soap')}
            style={{
              padding: '10px 14px',
              border: 'none',
              borderBottom: activeTab === 'soap' ? '2px solid var(--accent-primary)' : '2px solid transparent',
              background: 'none',
              color: activeTab === 'soap' ? 'var(--accent-primary)' : 'var(--text-muted)',
              fontWeight: 600,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <FileText size={14} /> Real-Time SOAP Note
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', background: 'var(--bg-subtle)' }}>
          {activeTab === 'live' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Transcript Display Box */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: `2px solid ${scribeState.isRecording ? 'var(--status-danger)' : 'var(--border-medium)'}`,
                  borderRadius: '8px',
                  padding: '16px',
                  minHeight: '140px',
                  maxHeight: '220px',
                  overflowY: 'auto',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  lineHeight: 1.6,
                  color: 'var(--text-primary)',
                }}
              >
                {scribeState.transcript || scribeState.interimTranscript ? (
                  <span>
                    {scribeState.transcript}
                    <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', marginLeft: '4px' }}>
                      {scribeState.interimTranscript}
                    </span>
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>
                    {isWebSpeechSupported
                      ? 'Press "Start Recording" or click "Simulate Bedside Dictation" below to dictate patient findings...'
                      : 'Browser microphone transcription requires Chrome/Edge, or click "Simulate Bedside Dictation" below.'}
                  </span>
                )}
              </div>

              {/* Real-time Extracted Entities Strip */}
              {scribeState.sanitizedResult && (
                <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-medium)', borderRadius: '8px', padding: '14px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
                    Real-Time Medical Entities Parsed by Nexus Ingestion Sanitizer:
                  </div>

                  {/* Affirmed Findings */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Findings:</span>
                    {scribeState.sanitizedResult.affirmedFindings.length > 0 ? (
                      scribeState.sanitizedResult.affirmedFindings.map((f, i) => (
                        <span key={i} className="badge badge-verified" style={{ fontSize: '11px' }}>
                          ✓ {f}
                        </span>
                      ))
                    ) : (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Listening for findings...</span>
                    )}
                  </div>

                  {/* Negations */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Negations:</span>
                    {scribeState.sanitizedResult.deniedFindings.length > 0 ? (
                      scribeState.sanitizedResult.deniedFindings.map((n, i) => (
                        <span key={i} className="badge badge-safety" style={{ fontSize: '11px' }}>
                          ✕ Denies: {n}
                        </span>
                      ))
                    ) : (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>None recorded</span>
                    )}
                  </div>

                  {/* Extracted Vitals */}
                  {Object.keys(scribeState.sanitizedResult.extractedVitals).length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Vitals Detected:</span>
                      {Object.entries(scribeState.sanitizedResult.extractedVitals).map(([k, v]) => (
                        <span key={k} className="badge badge-nexus" style={{ fontSize: '11px' }}>
                          {k}: {v.value} {v.unit}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-medium)',
                borderRadius: '8px',
                padding: '20px',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                lineHeight: 1.6,
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
              }}
            >
              {scribeState.generatedSoapNote?.fullMarkdown || 'Speak or dictate to generate live SOAP progress note...'}
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-surface)',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          {/* Record Toggle Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={handleToggleRecord}
              className={`btn btn-sm ${scribeState.isRecording ? 'btn-danger' : 'btn-primary'}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700 }}
            >
              {scribeState.isRecording ? <MicOff size={16} /> : <Mic size={16} />}
              {scribeState.isRecording ? 'Stop Recording' : 'Start Bedside Voice Recording'}
            </button>

            <button
              onClick={handleDemoFill}
              className="btn btn-sm btn-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}
              title="Inject a realistic clinical bedside evaluation audio dictation"
            >
              <Sparkles size={13} color="var(--accent-primary)" /> Simulate Bedside Dictation
            </button>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={handleCopy}
              className="btn btn-sm btn-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}
            >
              {copied ? <Check size={13} color="var(--status-success)" /> : <Copy size={13} />}
              {copied ? 'Copied!' : 'Copy'}
            </button>

            <button
              onClick={handleInsert}
              disabled={!scribeState.transcript.trim()}
              className="btn btn-sm btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}
            >
              <FileText size={13} /> Insert into Case Chart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
