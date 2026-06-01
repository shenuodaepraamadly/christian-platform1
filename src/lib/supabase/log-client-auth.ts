"use client";

import { createClient, resetBrowserSupabaseClient } from "@/utils/supabase/client";
import {
  clearSupabaseAuthCookiesInBrowser,
  getSupabaseAuthCookieNamesFromBrowser,
} from "@/lib/supabase/diagnostics";

/**
 * Client auth diagnostics requested for network/cookie investigation.
 */
export async function logClientAuthDiagnostics(label: string): Promise<void> {
  console.log(`--- AUTH_DIAG [${label}] ---`);
  console.log(
    "NEXT_PUBLIC_SUPABASE_URL:",
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  console.log("ALL_COOKIES:", typeof document !== "undefined" ? document.cookie : "(ssr)");
  console.log(
    "SB_AUTH_COOKIES:",
    getSupabaseAuthCookieNamesFromBrowser()
  );

  const supabase = createClient();
  const { data, error } = await supabase.auth.getSession();
  console.log(
    label.includes("LOGOUT") ? "SESSION_AFTER_LOGOUT:" : "SESSION_BEFORE_LOGIN:",
    { session: data.session?.user?.id ?? null, error: error?.message ?? null }
  );
}

export async function runClientLogoutCleanup(): Promise<void> {
  const supabase = createClient();

  // WHY: local scope clears storage/cookies without a network call (avoids TLS failures)
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    console.log("LOGOUT_LOCAL_SIGNOUT_ERROR:", error.message);
  }

  clearSupabaseAuthCookiesInBrowser();
  resetBrowserSupabaseClient();

  await logClientAuthDiagnostics("AFTER_CLIENT_CLEANUP");
}
