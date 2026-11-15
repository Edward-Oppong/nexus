// ============================================================
// supabase/functions/icd11-search/index.ts
// WHO ICD-11 MMS API Proxy — Server-Side CORS Bridge
//
// Proxies search requests to the WHO ICD-11 Mortality & Morbidity
// Statistics (MMS) linearization API, which blocks browser CORS.
//
// WHO ICD-11 API: https://icd.who.int/icdapi
// Auth endpoint:  https://icdaccessmanagement.who.int/connect/token
// Search API:     https://id.who.int/icd/release/11/2024-01/mms/search
//
// Token caching: WHO access tokens are valid for 1 hour.
// This function caches the token in module scope across warm invocations
// to avoid hammering the auth endpoint on every request.
//
// Env secrets required (set via `supabase secrets set`):
//   WHO_ICD11_CLIENT_ID     — from https://icd.who.int/icdapi
//   WHO_ICD11_CLIENT_SECRET — from https://icd.who.int/icdapi
//
// Graceful degradation: If WHO credentials are absent or the API
// is unreachable, the function returns empty results with a
// `degraded: true` flag — the browser client falls back to the
// local 50-entry ontology registry.
// ============================================================

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

// ── Types ─────────────────────────────────────────────────────
interface SearchRequest {
  query: string;
  organSystem?: string;
  limit?: number;
  includeChapter?: string; // ICD-11 chapter code filter e.g. "12"
}

interface Icd11SearchHit {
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

interface SearchResponse {
  success: boolean;
  query: string;
  count: number;
  results: Icd11SearchHit[];
  degraded: boolean;
  degradedReason?: string;
  apiVersion: string;
  retrievedAt: string;
}

// ── WHO API Token Cache (module-scope, survives warm invocations) ─
let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getWhoToken(clientId: string, clientSecret: string): Promise<string> {
  const now = Date.now();
  // Refresh 5 minutes before expiry
  if (cachedToken && now < tokenExpiresAt - 300_000) {
    return cachedToken;
  }

  const params = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
    scope: 'icdapi_access',
  });

  const res = await fetch('https://icdaccessmanagement.who.int/connect/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`WHO token fetch failed: ${res.status} — ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  cachedToken = data.access_token as string;
  // WHO tokens are typically valid for 1 hour (3600s)
  tokenExpiresAt = now + (data.expires_in ?? 3600) * 1000;
  return cachedToken;
}

// ── Chapter → Organ System mapping ────────────────────────────
const CHAPTER_TO_ORGAN: Record<string, string> = {
  '01': 'Infectious',
  '02': 'Oncology',
  '03': 'Haematology',
  '04': 'Immunology',
  '05': 'Endocrine',
  '06': 'Psychiatric',
  '08': 'Neurological',
  '09': 'Ophthalmology',
  '10': 'ENT',
  '11': 'Cardiovascular',
  '12': 'Respiratory',
  '13': 'Gastrointestinal',
  '14': 'Dermatology',
  '15': 'Musculoskeletal',
  '16': 'Renal',
  '21': 'Undifferentiated',
  '22': 'Trauma',
};

// ICD-11 chapters that map to critical/urgent acuity
const CRITICAL_CHAPTERS = new Set(['11', '12', '08', '01']);
const URGENT_CHAPTERS = new Set(['13', '16', '03', '05', '22']);

function deriveAcuity(chapterCode: string, title: string): 'CRITICAL' | 'URGENT' | 'ROUTINE' {
  const lowerTitle = title.toLowerCase();
  if (
    CRITICAL_CHAPTERS.has(chapterCode) ||
    /acute|severe|emergency|critical|failure|shock|arrest|embolism|infarct/i.test(lowerTitle)
  ) {
    return 'CRITICAL';
  }
  if (URGENT_CHAPTERS.has(chapterCode) || /exacerbation|flare|obstruct|rupture|bleeding/i.test(lowerTitle)) {
    return 'URGENT';
  }
  return 'ROUTINE';
}

function isMustNotMissTitle(title: string): boolean {
  return /pulmonary embolism|aortic dissection|myocardial infarction|cardiac arrest|stroke|subarachnoid|meningitis|septic shock|tension pneumothorax|acute respiratory distress|ards|anaphylaxis|eclampsia|ruptured|ectopic/i.test(
    title
  );
}

// ── Transform raw WHO API entity into our Icd11SearchHit shape ─
function transformWhoEntity(entity: Record<string, unknown>, chapterCode: string): Icd11SearchHit {
  const title = (entity.title as string | undefined) || (entity.name as string | undefined) || 'Unknown';
  const code = (entity.theCode as string | undefined) || (entity.id as string | undefined) || '';
  const uri = (entity['@id'] as string | undefined) || `http://id.who.int/icd/release/11/mms/${code}`;
  const chapter = CHAPTER_TO_ORGAN[chapterCode] || 'General';
  const acuity = deriveAcuity(chapterCode, title);

  // WHO API sometimes returns synonyms under `synonyms` or `inclusions`
  const rawSynonyms = (entity.synonyms as string[] | undefined) || [];
  const inclusions = (entity.inclusions as Array<{ label?: { '@value'?: string } }> | undefined) || [];
  const synonyms = [
    ...rawSynonyms,
    ...inclusions.map((i) => i?.label?.['@value'] || '').filter(Boolean),
  ].slice(0, 6);

  return {
    code,
    title,
    chapter: `${chapterCode} ${chapter}`,
    chapterCode,
    uri,
    synonyms,
    typicalAcuity: acuity,
    organSystem: chapter,
    isMustNotMiss: isMustNotMissTitle(title),
    source: 'WHO_LIVE_API',
  };
}

// ── Main handler ───────────────────────────────────────────────
serve(async (req) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  const corsHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  const retrievedAt = new Date().toISOString();

  try {
    const body: SearchRequest = await req.json();
    const { query = '', limit = 10 } = body;

    if (!query.trim()) {
      return new Response(
        JSON.stringify({
          success: false,
          query,
          count: 0,
          results: [],
          degraded: true,
          degradedReason: 'Empty query string provided.',
          apiVersion: 'WHO ICD-11 MMS 2024-01',
          retrievedAt,
        } satisfies SearchResponse),
        { status: 400, headers: corsHeaders }
      );
    }

    // Retrieve WHO credentials from Supabase secrets
    const clientId = Deno.env.get('WHO_ICD11_CLIENT_ID');
    const clientSecret = Deno.env.get('WHO_ICD11_CLIENT_SECRET');

    if (!clientId || !clientSecret) {
      return new Response(
        JSON.stringify({
          success: true,
          query,
          count: 0,
          results: [],
          degraded: true,
          degradedReason: 'WHO_ICD11_CLIENT_ID / WHO_ICD11_CLIENT_SECRET not configured. Falling back to local registry.',
          apiVersion: 'WHO ICD-11 MMS 2024-01',
          retrievedAt,
        } satisfies SearchResponse),
        { status: 200, headers: corsHeaders }
      );
    }

    // Obtain a valid WHO bearer token
    const token = await getWhoToken(clientId, clientSecret);

    // Query the WHO ICD-11 MMS search endpoint
    const searchUrl = new URL('https://id.who.int/icd/release/11/2024-01/mms/search');
    searchUrl.searchParams.set('q', query.trim());
    searchUrl.searchParams.set('flatResults', 'true');
    searchUrl.searchParams.set('highlightingEnabled', 'false');
    searchUrl.searchParams.set('useFlexisearch', 'true');
    searchUrl.searchParams.set('medicalCodingMode', 'true');

    const whoRes = await fetch(searchUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'Accept-Language': 'en',
        'API-Version': 'v2',
      },
      signal: AbortSignal.timeout(8000), // 8s timeout
    });

    if (!whoRes.ok) {
      const errText = await whoRes.text();
      throw new Error(`WHO API error ${whoRes.status}: ${errText.slice(0, 300)}`);
    }

    const whoData = await whoRes.json();

    // WHO ICD-11 MMS search response shape:
    // { destinationEntities: Array<{ theCode, title, id, chapter, synonyms, ... }> }
    const rawEntities: Array<Record<string, unknown>> =
      whoData.destinationEntities || whoData.words || [];

    const results: Icd11SearchHit[] = rawEntities
      .slice(0, limit)
      .map((entity) => {
        // Extract chapter code from the entity's id URI or chapter field
        const idStr = (entity['@id'] as string | undefined) || (entity.id as string | undefined) || '';
        // URI pattern: .../release/11/<chapterCode>/...
        const chapterMatch = idStr.match(/\/release\/11\/([^/]+)/);
        const chapterCode = chapterMatch ? chapterMatch[1].padStart(2, '0').slice(0, 2) : '21';
        return transformWhoEntity(entity, chapterCode);
      })
      .filter((hit) => hit.code && hit.title && hit.title !== 'Unknown');

    const response: SearchResponse = {
      success: true,
      query,
      count: results.length,
      results,
      degraded: false,
      apiVersion: 'WHO ICD-11 MMS 2024-01',
      retrievedAt,
    };

    return new Response(JSON.stringify(response), { status: 200, headers: corsHeaders });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Internal server error';
    console.error('[icd11-search] Error:', errorMsg);

    // Return degraded response (not an error 500) so the browser client
    // gracefully falls back to the local registry without throwing.
    const degradedResponse: SearchResponse = {
      success: true,
      query: '',
      count: 0,
      results: [],
      degraded: true,
      degradedReason: `WHO API unreachable: ${errorMsg.slice(0, 200)}. Local registry active.`,
      apiVersion: 'WHO ICD-11 MMS 2024-01',
      retrievedAt,
    };
    return new Response(JSON.stringify(degradedResponse), { status: 200, headers: corsHeaders });
  }
});
