/**
 * Validates Supabase public env vars at runtime.
 * WHY: Missing vars produce opaque "fetch failed" / invalid URL errors in middleware and login.
 */
export function getSupabaseEnv(): {
  url: string;
  anonKey: string;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Add them to christian-platform/.env.local and restart the dev server."
    );
  }

  try {
    new URL(url);
  } catch {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL is malformed: "${url}". Expected https://<project-ref>.supabase.co`
    );
  }

  return { url, anonKey };
}

/** Server-side env diagnostics (safe — no secrets logged). */
export function logSupabaseEnvDiagnostics(context: string): void {
  const { url } = getSupabaseEnv();
  console.log(`[${context}] NEXT_PUBLIC_SUPABASE_URL:`, url);
  console.log(`[${context}] AUTH_ENDPOINT:`, `${url}/auth/v1/token`);
}

/**
 * Matches Supabase SSR cookie names for any project ref, e.g.:
 * - sb-jwutlgxbwupubdaebuup-auth-token
 * - sb-<ref>-auth-token.0 (chunks)
 * - sb-<ref>-auth-token-code-verifier (PKCE)
 * WHY: Project ref is embedded in the name — never hardcode a single cookie name.
 */
export const SUPABASE_AUTH_COOKIE_PATTERN =
  /^sb-[a-z0-9-]+-auth-token(?:\.\d+|-code-verifier)?$/i;

export function isSupabaseAuthCookieName(name: string): boolean {
  return SUPABASE_AUTH_COOKIE_PATTERN.test(name);
}

/** True when the request carries Supabase auth cookies (avoids needless Auth API calls). */
export function hasSupabaseAuthCookies(
  cookies: { name: string }[]
): boolean {
  return cookies.some((cookie) => isSupabaseAuthCookieName(cookie.name));
}

/** Derives the expected auth cookie prefix from the Supabase project URL (for debugging only). */
export function getSupabaseAuthCookiePrefix(url: string): string {
  try {
    const hostname = new URL(url).hostname.split(".")[0];
    return `sb-${hostname}-auth-token`;
  } catch {
    return "sb-<project-ref>-auth-token";
  }
}
