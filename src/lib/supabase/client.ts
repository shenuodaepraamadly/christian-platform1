import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

/**
 * Browser Supabase client (@supabase/ssr singleton).
 */
export function createClient(): SupabaseClient {
  if (browserClient) {
    return browserClient;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Add them to christian-platform/.env.local and restart the dev server."
    );
  }

  browserClient = createBrowserClient(url, anonKey, { isSingleton: true });
  return browserClient;
}

/** Drop cached client after logout so the next login does not reuse a stale session. */
export function resetBrowserSupabaseClient(): void {
  browserClient = null;
}
