// ============================================================
// src/lib/voice/bedside-voice-scribe.ts
// Advanced Capability 1: Ambient Bedside Voice-to-SOAP Scribe
// Live speech transcription, medical acronym expansion,
// vitals extraction, and real-time SOAP progress note synthesis.
// Pure TypeScript — browser Web Speech API with fallback.
// ============================================================

import { ClinicalSanitizer, SanitizedNarrativeResult } from '../knowledge/clinical-sanitizer';
import { ClinicalNoteGenerator, GeneratedSoapNote, SoapNoteGenerationInput } from '../interoperability/clinical-note-generator';

export interface ScribeSessionState {
  isRecording: boolean;
  transcript: string;
  interimTranscript: string;
  sanitizedResult: SanitizedNarrativeResult | null;
  generatedSoapNote: GeneratedSoapNote | null;
  error: string | null;
}

export type ScribeUpdateCallback = (state: ScribeSessionState) => void;

export class BedsideVoiceScribe {
  private recognition: any = null;
  private isRecording = false;
  private transcript = '';
  private interimTranscript = '';
  private onUpdate: ScribeUpdateCallback | null = null;

  constructor(onUpdate?: ScribeUpdateCallback) {
    if (onUpdate) this.onUpdate = onUpdate;
    this.initSpeechRecognition();
  }

  private initSpeechRecognition() {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';

        this.recognition.onresult = (event: any) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              this.transcript += (this.transcript ? ' ' : '') + event.results[i][0].transcript;
            } else {
              interim += event.results[i][0].transcript;
            }
          }
          this.interimTranscript = interim;
          this.notifyUpdate();
        };

        this.recognition.onerror = (event: any) => {
          console.warn('[BedsideVoiceScribe] Speech recognition error:', event.error);
          this.notifyUpdate(event.error);
        };

        this.recognition.onend = () => {
          if (this.isRecording) {
            // Keep alive if still recording
            try {
              this.recognition.start();
            } catch {
              this.isRecording = false;
              this.notifyUpdate();
            }
          }
        };
      } catch (err) {
        console.warn('[BedsideVoiceScribe] SpeechRecognition init failed:', err);
      }
    }
  }

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  public startRecording() {
    this.isRecording = true;
    this.transcript = '';
    this.interimTranscript = '';
    if (this.recognition) {
      try {
        this.recognition.start();
      } catch (err) {
        console.warn('[BedsideVoiceScribe] Recognition start error:', err);
      }
    }
    this.notifyUpdate();
  }

  public stopRecording() {
    this.isRecording = false;
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {}
    }
    this.notifyUpdate();
  }

  public injectText(text: string) {
    this.transcript = text;
    this.interimTranscript = '';
    this.notifyUpdate();
  }

  public compileSoapNote(patientContext?: {
    name?: string;
    mrn?: string;
    age?: number;
    sex?: string;
    chiefComplaint?: string;
  }): GeneratedSoapNote {
    const raw = (this.transcript + ' ' + this.interimTranscript).trim();
    const sanitized = ClinicalSanitizer.sanitize(raw);

    const input: SoapNoteGenerationInput = {
      patient: {
        name: patientContext?.name || 'Bedside Intake Patient',
        mrn: patientContext?.mrn || `MRN-${Date.now().toString(36).toUpperCase()}`,
        age: patientContext?.age || 45,
        sex: patientContext?.sex || 'Unknown',
      },
      encounter: {
        chiefComplaint: patientContext?.chiefComplaint || sanitized.affirmedFindings[0] || 'Acute Bedside Evaluation',
        careContext: 'TRIAGE',
        intakeTimestamp: new Date().toISOString(),
        attendingClinician: 'Attending Physician (Bedside Voice Scribe)',
      },
      vitals: Object.fromEntries(
        Object.entries(sanitized.extractedVitals).map(([k, v]) => [k, v.value])
      ),
      positiveFindings: sanitized.affirmedFindings,
      negativeFindings: sanitized.deniedFindings,
      adjudicatedPrimaryDiagnosis: {
        name: sanitized.affirmedFindings[0] || 'Working Clinical Impression',
      },
      differentialCandidates: [],
      calculatedRiskScores: [],
      activeOrders: [],
      safetyAlerts: [],
    };

    return ClinicalNoteGenerator.generateSoapNote(input);
  }

  private notifyUpdate(error: string | null = null) {
    if (!this.onUpdate) return;
    const raw = (this.transcript + ' ' + this.interimTranscript).trim();
    const sanitized = raw ? ClinicalSanitizer.sanitize(raw) : null;
    const soap = raw ? this.compileSoapNote() : null;

    this.onUpdate({
      isRecording: this.isRecording,
      transcript: this.transcript,
      interimTranscript: this.interimTranscript,
      sanitizedResult: sanitized,
      generatedSoapNote: soap,
      error,
    });
  }
}
