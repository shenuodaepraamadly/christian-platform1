"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseAuthCookieName } from "@/lib/supabase/env";
import { createClient } from "@/utils/supabase/server";

/**
 * Deletes all Supabase auth cookies from the server cookie store.
 * WHY: signOut() needs network; when Node TLS fails, cookies must still be removed.
 */
async function purgeServerAuthCookies(): Promise<{
  before: string[];
  after: string[];
}> {
  const cookieStore = await cookies();
  const before = cookieStore
    .getAll()
    .filter((c) => isSupabaseAuthCookieName(c.name))
    .map((c) => c.name);

  for (const name of before) {
    cookieStore.delete(name);
  }

  const after = cookieStore
    .getAll()
    .filter((c) => isSupabaseAuthCookieName(c.name))
    .map((c) => c.name);

  return { before, after };
}

/**
 * Server-side logout: purge cookies first, then attempt global revoke.
 */
export async function logoutAction(): Promise<void> {
  const purged = await purgeServerAuthCookies();
  console.log("LOGOUT_SERVER_COOKIES_BEFORE:", purged.before);
  console.log("LOGOUT_SERVER_COOKIES_AFTER:", purged.after);

  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (error) {
    console.log("LOGOUT_SERVER_SIGNOUT_ERROR:", error.message);
  }

  redirect("/login");
}
