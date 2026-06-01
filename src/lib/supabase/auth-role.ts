import type { SupabaseClient } from "@supabase/supabase-js";
import { isEmployee, isSystemAdmin, isUserRole, type UserRole } from "@/lib/auth/roles";
import { getSupabaseErrorMessage } from "@/lib/supabase/resolve-relation";

export async function fetchUserRole(
  supabase: SupabaseClient,
  userId: string
): Promise<{ role: UserRole; error: string | null }> {
  const { data, error } = await supabase
    .from("users")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    return { role: "user", error: getSupabaseErrorMessage(error) };
  }

  const role = data?.role;
  if (isUserRole(role)) {
    return { role, error: null };
  }

  return { role: "user", error: null };
}

export async function requireContentAdmin(
  supabase: SupabaseClient,
  userId: string
): Promise<{ ok: true; role: UserRole } | { ok: false; role: UserRole; error: string }> {
  const { role, error } = await fetchUserRole(supabase, userId);

  if (error) {
    return { ok: false, role, error };
  }

  if (!isEmployee(role)) {
    return { ok: false, role, error: "ليس لديك صلاحية الوصول إلى لوحة المحتوى." };
  }

  return { ok: true, role };
}

export async function requireAdmin(
  supabase: SupabaseClient,
  userId: string
): Promise<{ ok: true; role: UserRole } | { ok: false; role: UserRole; error: string }> {
  const { role, error } = await fetchUserRole(supabase, userId);

  if (error) {
    return { ok: false, role, error };
  }

  if (!isEmployee(role)) {
    return { ok: false, role, error: "ليس لديك صلاحية الوصول إلى لوحة الإدارة." };
  }

  return { ok: true, role };
}

export async function requireSystemAdmin(
  supabase: SupabaseClient,
  userId: string
): Promise<{ ok: true; role: UserRole } | { ok: false; role: UserRole; error: string }> {
  const { role, error } = await fetchUserRole(supabase, userId);

  if (error) {
    return { ok: false, role, error };
  }

  if (!isSystemAdmin(role)) {
    return { ok: false, role, error: "ليس لديك صلاحية الوصول إلى لوحة مدير النظام." };
  }

  return { ok: true, role };
}
