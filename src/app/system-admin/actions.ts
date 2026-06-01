"use server";

import { revalidatePath } from "next/cache";
import type { UserRole } from "@/lib/auth/roles";
import { requireSystemAdmin } from "@/lib/supabase/auth-role";
import {
  mutationError,
  mutationSuccess,
  noRowsAffected,
  type MutationResult,
} from "@/lib/supabase/mutation-result";
import { createClient } from "@/utils/supabase/server";
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

async function assertSystemAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase: null, userId: null, error: "يجب تسجيل الدخول." };
  }

  const check = await requireSystemAdmin(supabase, user.id);
  if (!check.ok) {
    return { supabase: null, userId: null, error: check.error };
  }

  return { supabase, userId: user.id, error: null };
}

export async function promoteUserToEmployeeAction(
  userId: string
): Promise<MutationResult> {
  const action = "promoteUserToEmployeeAction";
  const ctx = await assertSystemAdmin();
  if (ctx.error || !ctx.userId) {
    return { error: ctx.error ?? "غير مصرح." };
  }

  // Use admin client to bypass RLS for users table
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabaseAdmin
    .from("users")
    .update({ role: "admin" satisfies UserRole })
    .eq("id", userId)
    .eq("role", "user")
    .select("id");

  if (error) return mutationError(action, error, { userId });
  if (!data?.length) {
    return noRowsAffected(action, {
      userId,
      hint: "المستخدم غير موجود أو ليس بدور user",
    });
  }

  revalidatePath("/system-admin/users");
  revalidatePath("/system-admin/employees");
  return mutationSuccess();
}

export async function demoteEmployeeAction(
  userId: string
): Promise<MutationResult> {
  const action = "demoteEmployeeAction";
  const ctx = await assertSystemAdmin();
  if (ctx.error || !ctx.userId) {
    return { error: ctx.error ?? "غير مصرح." };
  }

  // Use admin client to bypass RLS for users table
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabaseAdmin
    .from("users")
    .update({ role: "user" satisfies UserRole })
    .eq("id", userId)
    .eq("role", "employee")
    .select("id");

  if (error) return mutationError(action, error, { userId });
  if (!data?.length) {
    return noRowsAffected(action, {
      userId,
      hint: "المستخدم غير موجود أو ليس موظفاً",
    });
  }

  revalidatePath("/system-admin/users");
  revalidatePath("/system-admin/employees");
  return mutationSuccess();
}

export async function updatePlatformThemeAction(input: {
  settingsId: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}): Promise<MutationResult> {
  const action = "updatePlatformThemeAction";
  const ctx = await assertSystemAdmin();
  if (ctx.error || !ctx.userId) {
    return { error: ctx.error ?? "غير مصرح." };
  }

  // Use admin client to bypass RLS for platform_settings
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabaseAdmin
    .from("platform_settings")
    .update({
      primary_color: input.primaryColor,
      secondary_color: input.secondaryColor,
      accent_color: input.accentColor,
      updated_at: new Date().toISOString(),
      updated_by: ctx.userId,
    })
    .eq("id", input.settingsId)
    .select("id");

  if (error) return mutationError(action, error, { settingsId: input.settingsId });
  if (!data?.length) {
    return noRowsAffected(action, { settingsId: input.settingsId });
  }

  revalidatePath("/", "layout");
  revalidatePath("/system-admin/theme");
  return mutationSuccess();
}
