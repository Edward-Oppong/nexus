// ============================================================
// src/lib/knowledge/icd11-api-service.ts
// WHO ICD-11 Live API Service — Browser Client
//
// Calls the `icd11-search` Supabase Edge Function (server-side proxy)
// to query the full WHO ICD-11 MMS catalog of 17,000+ diagnoses.
//
// Key design decisions:
//  1. NEVER calls WHO API directly from the browser (CORS blocked).
//     Always routes via the Supabase Edge Function proxy.
//  2. In-memory TTL cache: identical queries within 15 minutes are
//     served from cache — no redundant API calls during a session.
//  3. Graceful degradation: if Supabase is not configured, the edge
//     function returns `degraded: true`, and this service falls back
//     to the local 50-entry icd11-ontology.ts registry.
//  4. The async `enrichDifferentialWithWhoApi()` function augments an
//     existing synchronous differential list with live WHO results,
//     without changing the synchronous `generateDifferentialHypotheses`
//     pipeline (preserves all call sites).
// ============================================================

import { supabase, isSupabaseConfigured } from '../supabase/client';
import {
  searchIcd11Catalog,
  getMustNotMissEmergencies,
  Icd11DiagnosticConcept,
} from './icd11-ontology';
import { CandidateHypothesis, InformationGap } from '../../domain/hypothesis';

// ── API Response Types ─────────────────────────────────────────
export interface Icd11ApiHit {
  code: string;
  title: string;
  chapter: string;
  chapterCode: string;
  uri: string;
  synonyms: string[];
  typicalAcuity: 'CRITICAL' | 'URGENT' | 'ROUTINE';
  organSystem: string;
  isMustNotMiss: boolean;
  source: 'WHO_LIVE_API' | 'LOCAL_REGISTRY';
}

export interface Icd11SearchApiResponse {
  success: boolean;
  query: string;
  count: number;
  results: Icd11ApiHit[];
  degraded: boolean;
  degradedReason?: string;
  apiVersion: string;
  retrievedAt: string;
}

export interface WhoApiSearchOptions {
  organSystem?: string;
  limit?: number;
}

export interface EnrichmentResult {
  addedHypotheses: CandidateHypothesis[];
  addedGaps: InformationGap[];
  source: 'WHO_LIVE_API' | 'LOCAL_REGISTRY' | 'SKIPPED';
  apiStatus: 'OK' | 'DEGRADED' | 'NOT_CONFIGURED';
}

// ── In-Memory TTL Cache ────────────────────────────────────────
interface CacheEntry {
  results: Icd11ApiHit[];
  expiresAt: number;
  source: 'WHO_LIVE_API' | 'LOCAL_REGISTRY';
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const queryCache = new Map<string, CacheEntry>();

function cacheKey(query: string, options?: WhoApiSearchOptions): string {
  return `${query.toLowerCase().trim()}|${options?.organSystem || ''}|${options?.limit || 10}`;
}

function getCached(key: string): CacheEntry | null {
  const entry = queryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    queryCache.delete(key);
    return null;
  }
  return entry;
}

function setCache(key: string, results: Icd11ApiHit[], source: 'WHO_LIVE_API' | 'LOCAL_REGISTRY'): void {
  queryCache.set(key, { results, expiresAt: Date.now() + CACHE_TTL_MS, source });
}

// ── Local registry → ApiHit adapter ───────────────────────────
function localConceptToApiHit(concept: Icd11DiagnosticConcept): Icd11ApiHit {
  return {
    code: concept.code,
    title: concept.title,
    chapter: concept.chapter,
    chapterCode: concept.chapterCode,
    uri: concept.uri,
    synonyms: concept.synonyms,
    typicalAcuity: concept.typicalAcuity,
    organSystem: concept.organSystem,
    isMustNotMiss: concept.isMustNotMiss ?? false,
    source: 'LOCAL_REGISTRY',
  };
}

// ── Core: search WHO ICD-11 via Edge Function (with local fallback) ─
export async function searchWhoIcd11(
  query: string,
  options?: WhoApiSearchOptions
): Promise<{ hits: Icd11ApiHit[]; source: 'WHO_LIVE_API' | 'LOCAL_REGISTRY'; degraded: boolean }> {
  if (!query.trim()) return { hits: [], source: 'LOCAL_REGISTRY', degraded: false };

  const key = cacheKey(query, options);
  const cached = getCached(key);
  if (cached) return { hits: cached.results, source: cached.source, degraded: false };

  // Attempt WHO API via Supabase Edge Function
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.functions.invoke<Icd11SearchApiResponse>('icd11-search', {
        body: {
          query: query.trim(),
          organSystem: options?.organSystem,
          limit: options?.limit ?? 10,
        },
      });

      if (!error && data && !data.degraded && data.results.length > 0) {
        setCache(key, data.results, 'WHO_LIVE_API');
        return { hits: data.results, source: 'WHO_LIVE_API', degraded: false };
      }

      // Degraded response from edge function — fall through to local
      if (data?.degraded) {
        console.info('[icd11-api] WHO API degraded:', data.degradedReason || 'Unknown');
      }
    } catch (err) {
      console.warn('[icd11-api] Edge function call failed, using local registry:', err);
    }
  }

  // Local registry fallback
  const localHits = searchIcd11Catalog(query, {
    organSystem: options?.organSystem,
    limit: options?.limit ?? 10,
  }).map(localConceptToApiHit);

  setCache(key, localHits, 'LOCAL_REGISTRY');
  return { hits: localHits, source: 'LOCAL_REGISTRY', degraded: true };
}

// ── Get Must-Not-Miss via WHO API (with local fallback) ────────
export async function getWhoMustNotMiss(
  organSystem?: string
): Promise<{ hits: Icd11ApiHit[]; source: 'WHO_LIVE_API' | 'LOCAL_REGISTRY' }> {
  // For Must-Not-Miss, always combine: local authoritative registry + live API
  const localHits = getMustNotMissEmergencies(organSystem).map(localConceptToApiHit);

  if (!isSupabaseConfigured) {
    return { hits: localHits, source: 'LOCAL_REGISTRY' };
  }

  try {
    const mnmQuery = organSystem
      ? `acute ${organSystem.toLowerCase()} emergency must not miss`
      : 'acute emergency critical must not miss';

    const { hits: apiHits, source } = await searchWhoIcd11(mnmQuery, {
      organSystem,
      limit: 15,
    });

    if (source === 'WHO_LIVE_API') {
      // Merge: local registry first (authoritative), then API extras
      const seenCodes = new Set(localHits.map((h) => h.code));
      const merged = [
        ...localHits,
        ...apiHits.filter((h) => !seenCodes.has(h.code) && h.isMustNotMiss),
      ];
      return { hits: merged, source: 'WHO_LIVE_API' };
    }
  } catch {
    // Fall through to local
  }

  return { hits: localHits, source: 'LOCAL_REGISTRY' };
}

// ── Differential Enrichment: async post-creation augmentation ─
//
// Called AFTER `generateDifferentialHypotheses()` has produced the
// initial synchronous list. Adds up to `maxNewHypotheses` additional
// candidates from the live WHO API (17,000+ catalog), de-duped against
// the existing hypothesis titles.
//
// This does NOT change the synchronous pipeline; it only adds more.
// The caller decides whether/how to merge addedHypotheses into the case.
export async function enrichDifferentialWithWhoApi({
  caseId,
  chiefComplaint,
  existingHypothesisTitles,
  existingGapIds,
  dominantOrganSystem,
  existingFindingIds,
  maxNewHypotheses = 3,
}: {
  caseId: string;
  chiefComplaint: string;
  existingHypothesisTitles: Set<string>;
  existingGapIds: Set<string>;
  dominantOrganSystem?: string;
  existingFindingIds: string[];
  maxNewHypotheses?: number;
}): Promise<EnrichmentResult> {
  if (!chiefComplaint.trim()) {
    return { addedHypotheses: [], addedGaps: [], source: 'SKIPPED', apiStatus: 'NOT_CONFIGURED' };
  }

  const addedHypotheses: CandidateHypothesis[] = [];
  const addedGaps: InformationGap[] = [];
  const seenTitles = new Set(existingHypothesisTitles);
  const seenGaps = new Set(existingGapIds);

  let apiStatus: EnrichmentResult['apiStatus'] = 'OK';
  let overallSource: EnrichmentResult['source'] = 'WHO_LIVE_API';

  const { hits, source, degraded } = await searchWhoIcd11(chiefComplaint, {
    organSystem: dominantOrganSystem,
    limit: 15,
  });

  if (degraded) {
    apiStatus = 'DEGRADED';
    overallSource = 'LOCAL_REGISTRY';
  } else {
    overallSource = source;
  }

  let added = 0;
  for (const hit of hits) {
    if (added >= maxNewHypotheses) break;
    if (seenTitles.has(hit.title)) continue;
    seenTitles.add(hit.title);
    added++;

    const baseIdx = existingHypothesisTitles.size + addedHypotheses.length + 1;
    const sourceLabel = hit.source === 'WHO_LIVE_API'
      ? 'WHO ICD-11 live API (17,000+ catalog)'
      : 'Local ICD-11 registry';

    addedHypotheses.push({
      id: `hyp-${caseId}-enrich-${baseIdx}`,
      caseId,
      title: hit.title,
      status: 'Uncertain',
      canonicalStatus: 'CANDIDATE',
      statusDetail: `ICD-11 ${hit.code} — Surfaced via ${sourceLabel}. ${
        hit.isMustNotMiss ? '⚠️ Must-Not-Miss: active exclusion required.' : 'Requires clinical exclusion.'
      }`,
      supportingFindingIds: existingFindingIds.slice(0, 2),
      contradictingFindingIds: [],
      informationGapIds: [],
      evidenceIds: [`ev-icd11-${hit.code.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`],
      nexusAssessment: `${sourceLabel} differential candidate (${hit.organSystem}, acuity: ${hit.typicalAcuity}). ICD-11 ${hit.code}.`,
      clinicalReviewStatus: 'Pending Review',
    });
  }

  return {
    addedHypotheses,
    addedGaps,
    source: overallSource,
    apiStatus,
  };
}

// ── Utility: check whether WHO API is live and credentials exist ─
export async function checkWhoApiHealth(): Promise<{
  reachable: boolean;
  credentialsConfigured: boolean;
  source: 'WHO_LIVE_API' | 'LOCAL_REGISTRY';
  latencyMs?: number;
}> {
  if (!isSupabaseConfigured) {
    return { reachable: false, credentialsConfigured: false, source: 'LOCAL_REGISTRY' };
  }

  const t0 = Date.now();
  try {
    const { hits, source, degraded } = await searchWhoIcd11('pneumonia', { limit: 1 });
    const latencyMs = Date.now() - t0;
    return {
      reachable: !degraded,
      credentialsConfigured: !degraded,
      source,
      latencyMs,
    };
  } catch {
    return { reachable: false, credentialsConfigured: false, source: 'LOCAL_REGISTRY' };
  }
}

// ── Clear the in-memory cache (useful for testing) ─────────────
export function clearIcd11ApiCache(): void {
  queryCache.clear();
}
