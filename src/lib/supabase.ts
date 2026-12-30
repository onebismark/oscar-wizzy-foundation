import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const key = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const hasSupabase = Boolean(url && key);

let client: SupabaseClient | null = null;

/** Server-side client with the public key. Row-level security decides what it can do. */
export function db(): SupabaseClient | null {
  if (!hasSupabase) return null;
  client ??= createClient(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Never let a slow database hold a page hostage: fail fast and use the fallback content.
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(5000) }) },
  });
  return client;
}
