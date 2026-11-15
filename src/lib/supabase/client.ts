// ============================================================
// src/lib/supabase/client.ts
// Supabase Client Initialization & Environment Configuration
// ============================================================

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const env =
  (typeof import.meta !== 'undefined' && (import.meta as any).env) ||
  ((globalThis as any).process && (globalThis as any).process.env) ||
  {};

const supabaseUrl = env.VITE_SUPABASE_URL || 'https://synthetic-nexus-preview.supabase.co';
// Support both key names: VITE_SUPABASE_ANON_KEY (standard) and the legacy VITE_SUPABASE_PUBLISHABLE_KEY
const supabaseAnonKey =
  env.VITE_SUPABASE_ANON_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'synthetic-preview-anonymous-token';

export const isSupabaseConfigured = Boolean(
  env.VITE_SUPABASE_URL &&
  (env.VITE_SUPABASE_ANON_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY)
);

// Instantiate standard Supabase client with auth session persistence
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
