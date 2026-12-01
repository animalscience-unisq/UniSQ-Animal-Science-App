import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Re-exported so other modules (e.g. lecturerAuth.ts, which needs to
// spin up a second, independent client) can build their own client
// without re-reading import.meta.env. Neither value is sensitive —
// both end up embedded in the public client bundle regardless.
export const SUPABASE_URL = url;
export const SUPABASE_ANON_KEY = anonKey;

// Whether a real backend is configured. When false, the app runs entirely
// against the bundled demo dataset (see demoData.ts) with progress kept
// in local IndexedDB only — no setup required, works immediately.
export const BACKEND_ENABLED = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = BACKEND_ENABLED
  ? createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;
