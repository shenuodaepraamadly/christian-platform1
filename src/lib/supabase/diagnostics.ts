import { isSupabaseAuthCookieName } from "@/lib/supabase/env";

/** Parses document.cookie into name/value pairs (non-httpOnly only). */
export function getBrowserCookieEntries(): { name: string; value: string }[] {
  if (typeof document === "undefined") return [];
  return document.cookie
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const eq = part.indexOf("=");
      if (eq === -1) return { name: part, value: "" };
      return {
        name: part.slice(0, eq),
        value: part.slice(eq + 1),
      };
    });
}

export function getSupabaseAuthCookieNamesFromBrowser(): string[] {
  return getBrowserCookieEntries()
    .map((c) => c.name)
    .filter((name) => isSupabaseAuthCookieName(name));
}

/**
 * WHY: signOut network can fail (TLS); force-delete every sb-* auth cookie visible to JS.
 * httpOnly chunks may remain until server logoutAction deletes them.
 */
export function clearSupabaseAuthCookiesInBrowser(): void {
  const names = getBrowserCookieEntries().map((c) => c.name);
  for (const name of names) {
    if (!isSupabaseAuthCookieName(name)) continue;
    document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
    document.cookie = `${name}=; path=/; max-age=0`;
  }
}

export function isNetworkAuthFailureMessage(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes("fetch failed") ||
    normalized.includes("failed to fetch") ||
    normalized.includes("network") ||
    normalized.includes("unable to verify") ||
    normalized.includes("certificate")
  );
}
