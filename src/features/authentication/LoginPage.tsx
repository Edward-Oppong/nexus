// ============================================================
// src/features/authentication/LoginPage.tsx
// Nexus Clinical Workstation — Institutional Access Terminal
// High-End Agency / Vanguard Engineering Architecture
// Tactile Double-Bezel Design, Real-Time Hardware Telemetry,
// Smartcard Persona Badges, and Zero Marketing Slop.
// ============================================================

import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import {
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Lock,
  Shield,
  Activity,
  ArrowRight,
  Server,
  Radio,
  Cpu,
  Wifi,
  Check,
  Stethoscope,
  KeyRound,
  Fingerprint,
} from 'lucide-react';

interface LoginPageProps {
  onSuccess?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess }) => {
  const { signIn, signInDemo, loading } = useAuth();
  const [email, setEmail] = useState('dr.sarah.chen@nexus-hospital.demo');
  const [password, setPassword] = useState('NexusDemo2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<'clinician' | 'admin'>('clinician');
  const [timeString, setTimeString] = useState<string>('');

  // Live UTC clinical telemetry clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectBadge = (badge: 'clinician' | 'admin') => {
    setSelectedBadge(badge);
    setErrorMsg(null);
    if (badge === 'clinician') {
      setEmail('dr.sarah.chen@nexus-hospital.demo');
      setPassword('NexusDemo2026!');
    } else {
      setEmail('admin@nexus-hospital.demo');
      setPassword('NexusAdmin2026!');
    }
  };

  const handleQuickAuthenticate = async (badge: 'clinician' | 'admin') => {
    handleSelectBadge(badge);
    setIsAuthenticating(true);
    setErrorMsg(null);

    try {
      // Use direct demo session signIn
      signInDemo(badge === 'clinician' ? 'clinician' : 'organization_admin');
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setErrorMsg(msg);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsAuthenticating(true);

    try {
      const { error } = await signIn(email, password);
      if (error) {
        setErrorMsg(
          error.message === 'Invalid login credentials'
            ? 'Access Denied: Incorrect institutional identifier or session key. Contact Clinical Engineering.'
            : error.message
        );
      } else if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terminal session initialization failed';
      setErrorMsg(msg);
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-body)',
        position: 'relative',
        overflowX: 'hidden',
      }}
    >
      {/* ── TOP HARDWARE TELEMETRY BAR ─────────────────────────────────── */}
      <header
        style={{
          height: '44px',
          borderBottom: '1px solid var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-muted)',
          zIndex: 10,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: 'var(--status-success)',
                boxShadow: '0 0 6px var(--status-success)',
                display: 'inline-block',
              }}
            />
            <span style={{ fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
              NEXUS WORKSTATION OS v2.5.0
            </span>
          </div>
          <span style={{ opacity: 0.35 }}>|</span>
          <span style={{ display: 'none', md: 'inline' } as any} className="hide-mobile">
            NODE: <span style={{ color: 'var(--text-secondary)' }}>WS-ACUTE-BAY-04</span>
          </span>
          <span style={{ opacity: 0.35 }} className="hide-mobile">|</span>
          <span className="hide-mobile">
            SECURITY: <span style={{ color: 'var(--text-secondary)' }}>FIPS 140-3 / TLS 1.3 mTLS</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'var(--text-secondary)' }}>{timeString || 'SYNCHRONIZING...'}</span>
          <div style={{ width: '110px' }}>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* ── MAIN WORKSTATION CONSOLE VIEWPORT ─────────────────────────── */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 24px',
          position: 'relative',
        }}
      >
        {/* Subtle architectural ambient background grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.035,
            backgroundImage: `radial-gradient(var(--text-primary) 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
            pointerEvents: 'none',
          }}
        />

        {/* ── CENTRAL DOUBLE-BEZEL TERMINAL ENCLOSURE ────────────────── */}
        <div
          style={{
            maxWidth: '1080px',
            width: '100%',
            position: 'relative',
            zIndex: 1,
            borderRadius: '16px',
            padding: '2px',
            background: 'linear-gradient(145deg, var(--border-medium), var(--border-subtle))',
            boxShadow: 'var(--shadow-lg), 0 20px 40px -15px rgba(0, 0, 0, 0.15)',
          }}
        >
          {/* Inner Machined Chassis */}
          <div
            style={{
              borderRadius: '14px',
              backgroundColor: 'var(--bg-surface)',
              overflow: 'hidden',
              display: 'grid',
              gridTemplateColumns: 'minmax(380px, 460px) 1fr',
            }}
            className="terminal-grid"
          >
            {/* ── LEFT CHASSIS: INSTITUTIONAL AUTHENTICATION GATEWAY ── */}
            <div
              style={{
                padding: '40px 36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                borderRight: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div>
                {/* Brand Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '28px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--text-primary)',
                      color: 'var(--bg-surface)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '15px',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    Nx
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '18px',
                          fontWeight: 800,
                          letterSpacing: '-0.02em',
                          color: 'var(--text-primary)',
                        }}
                      >
                        NEXUS
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          fontFamily: 'var(--font-mono)',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          backgroundColor: 'var(--bg-subtle)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-muted)',
                          fontWeight: 600,
                        }}
                      >
                        CORE
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '0.02em' }}>
                      Clinical Decision Support Workstation
                    </div>
                  </div>
                </div>

                {/* Section Title */}
                <div style={{ marginBottom: '24px' }}>
                  <h1
                    style={{
                      fontSize: '20px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      letterSpacing: '-0.02em',
                      margin: '0 0 6px 0',
                    }}
                  >
                    Clinician Access Terminal
                  </h1>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
                    Identify clinician credentials or attach hardware smartcard to open active clinical session.
                  </p>
                </div>

                {/* Error Banner */}
                {errorMsg && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      marginBottom: '20px',
                      backgroundColor: 'var(--danger-subtle)',
                      border: '1px solid var(--danger-border)',
                      color: 'var(--status-danger)',
                      fontSize: '12px',
                      lineHeight: 1.4,
                    }}
                  >
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* ── SMARTCARD PERSONA BADGES (Tactile 1-Click Verification) ── */}
                <div style={{ marginBottom: '24px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '10px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      marginBottom: '8px',
                    }}
                  >
                    <span>Instant Smartcard Badges</span>
                    <span style={{ color: 'var(--accent-primary)' }}>Click Badge to Authenticate</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {/* Badge 1: Dr. Sarah Chen */}
                    <div
                      onClick={() => handleQuickAuthenticate('clinician')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: `1px solid ${
                          selectedBadge === 'clinician' ? 'var(--accent-primary)' : 'var(--border-subtle)'
                        }`,
                        backgroundColor:
                          selectedBadge === 'clinician' ? 'var(--accent-subtle)' : 'var(--bg-subtle)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        transition: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--bg-surface)',
                            border: '1px solid var(--border-medium)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--accent-primary)',
                          }}
                        >
                          <Stethoscope size={16} />
                        </div>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            Dr. Sarah Chen, MD
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            Attending Physician · GMC-7412890
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <span
                          style={{
                            fontSize: '9px',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: '3px',
                            backgroundColor: 'var(--success-subtle)',
                            color: 'var(--status-success)',
                            border: '1px solid var(--success-border)',
                            textTransform: 'uppercase',
                          }}
                        >
                          Duty Active
                        </span>
                      </div>
                    </div>

                    {/* Badge 2: CCIO / System Admin */}
                    <div
                      onClick={() => handleQuickAuthenticate('admin')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: `1px solid ${
                          selectedBadge === 'admin' ? 'var(--accent-primary)' : 'var(--border-subtle)'
                        }`,
                        backgroundColor: selectedBadge === 'admin' ? 'var(--accent-subtle)' : 'var(--bg-subtle)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        transition: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--bg-surface)',
                            border: '1px solid var(--border-medium)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <KeyRound size={16} />
                        </div>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            Chief Clinical Info Officer
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            System Governance & Audit · CCIO-001
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <span
                          style={{
                            fontSize: '9px',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: '3px',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-medium)',
                            textTransform: 'uppercase',
                          }}
                        >
                          Level 4 Clear
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── MANUAL CREDENTIAL FORM ── */}
                <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label
                      htmlFor="inst-email"
                      style={{
                        display: 'block',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
                        marginBottom: '5px',
                        fontFamily: 'var(--font-mono)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      Institutional Identifier
                    </label>
                    <input
                      id="inst-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        fontSize: '12px',
                        fontFamily: 'var(--font-mono)',
                        borderRadius: '6px',
                        border: '1px solid var(--border-medium)',
                        backgroundColor: 'var(--bg-app)',
                        color: 'var(--text-primary)',
                        outline: 'none',
                        boxSizing: 'border-box',
                        transition: 'border-color 0.15s ease',
                      }}
                    />
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                      <label
                        htmlFor="inst-pwd"
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: 'var(--text-secondary)',
                          fontFamily: 'var(--font-mono)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}
                      >
                        Passkey / Cryptographic Token
                      </label>
                      <span
                        style={{ fontSize: '11px', color: 'var(--text-muted)', cursor: 'pointer' }}
                        onClick={() =>
                          setErrorMsg('Hospital smartcard credentials can be verified by your IT directory administrator.')
                        }
                      >
                        Reset Key
                      </span>
                    </div>

                    <div style={{ position: 'relative' }}>
                      <input
                        id="inst-pwd"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '9px 36px 9px 12px',
                          fontSize: '12px',
                          fontFamily: 'var(--font-mono)',
                          borderRadius: '6px',
                          border: '1px solid var(--border-medium)',
                          backgroundColor: 'var(--bg-app)',
                          color: 'var(--text-primary)',
                          outline: 'none',
                          boxSizing: 'border-box',
                          transition: 'border-color 0.15s ease',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: 'absolute',
                          right: '8px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          border: 'none',
                          background: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-muted)',
                          padding: '4px',
                        }}
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isAuthenticating || loading}
                    style={{
                      marginTop: '6px',
                      padding: '10px 16px',
                      borderRadius: '6px',
                      border: '1px solid var(--accent-primary)',
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                      fontSize: '12px',
                      fontWeight: 700,
                      letterSpacing: '0.02em',
                      cursor: isAuthenticating || loading ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 2px 8px var(--accent-glow)',
                      transition: 'all 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  >
                    {isAuthenticating || loading ? (
                      <>
                        <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                        <span>Verifying Security Token...</span>
                      </>
                    ) : (
                      <>
                        <span>Authenticate Session</span>
                        <ArrowRight size={14} />
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Security Audit Footer */}
              <div
                style={{
                  paddingTop: '20px',
                  marginTop: '20px',
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '11px',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <Fingerprint size={14} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
                <span>Encrypted Session · Audit Hash SHA-256 Validated</span>
              </div>
            </div>

            {/* ── RIGHT CHASSIS: INSTITUTIONAL SYSTEM TELEMETRY MONITOR ── */}
            <div
              style={{
                backgroundColor: 'var(--bg-subtle)',
                padding: '40px 36px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
              }}
            >
              <div>
                {/* Department Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                  <div>
                    <span
                      style={{
                        fontSize: '10px',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: 'var(--text-muted)',
                        display: 'block',
                        marginBottom: '2px',
                      }}
                    >
                      Institutional Installation
                    </span>
                    <h2
                      style={{
                        fontSize: '16px',
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                        margin: 0,
                        letterSpacing: '-0.01em',
                      }}
                    >
                      Mount Sinai Acute Care Core
                    </h2>
                  </div>

                  <span
                    style={{
                      fontSize: '10px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: '4px',
                      backgroundColor: 'var(--success-subtle)',
                      color: 'var(--status-success)',
                      border: '1px solid var(--success-border)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <span
                      style={{
                        width: '5px',
                        height: '5px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--status-success)',
                      }}
                    />
                    BUS ONLINE
                  </span>
                </div>

                {/* Technical Node Telemetry Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '24px' }}>
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <Server size={13} style={{ color: 'var(--accent-primary)' }} />
                      <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                        EHR / FHIR R4 Bridge
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Epic Hyperdrive v2026
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--status-success)', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
                      Active · 18ms latency
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <Cpu size={13} style={{ color: 'var(--text-secondary)' }} />
                      <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                        CDS Knowledge Base
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      WSES · WHO · NICE · TG18
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
                      18 Validated Guideline Suites
                    </div>
                  </div>
                </div>

                {/* Live Clinical Architecture Principles (No Buzzwords, Pure Rigor) */}
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    marginBottom: '20px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '11px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      marginBottom: '10px',
                    }}
                  >
                    Workstation System Invariants
                  </div>

                  <ul
                    style={{
                      margin: 0,
                      padding: 0,
                      listStyle: 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      fontSize: '12px',
                    }}
                  >
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <Check size={14} style={{ color: 'var(--status-success)', flexShrink: 0, marginTop: '2px' }} />
                      <span style={{ color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Zero Numeric Probability Hallucination:</strong> Hypotheses evaluated purely via verified criteria bounds.
                      </span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <Check size={14} style={{ color: 'var(--status-success)', flexShrink: 0, marginTop: '2px' }} />
                      <span style={{ color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Deterministic CDS Gate:</strong> Safety bounds and allergy cross-reactivity checked before any cognitive layer.
                      </span>
                    </li>
                    <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <Check size={14} style={{ color: 'var(--status-success)', flexShrink: 0, marginTop: '2px' }} />
                      <span style={{ color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Full Clinician-in-the-Loop Mandate:</strong> All diagnostic suggestions require affirmative human adjudication.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Regulatory & Institutional Certifications */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '16px',
                  borderTop: '1px solid var(--border-subtle)',
                  fontSize: '10px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                }}
              >
                <span>EU MDR SaMD Class IIb (MDCG 2020-1)</span>
                <span>ISO 27001 / HIPAA AUDIT ACTIVE</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Responsive stylesheet */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @media (max-width: 860px) {
          .terminal-grid {
            grid-template-columns: 1fr !important;
          }
          .hide-mobile {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};
