"use server";

import { revalidatePath } from "next/cache";
import { USER_ROLES, type UserRole } from "@/lib/auth/roles";
import { requireSystemAdmin } from "@/lib/supabase/auth-role";
import { assertMutationRows } from "@/lib/supabase/mutation-result";
import { createClient } from "@/utils/supabase/server";

function isAllowedRole(value: string): value is UserRole {
  return USER_ROLES.includes(value as UserRole);
}

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("يجب تسجيل الدخول.");
  }

  const check = await requireSystemAdmin(supabase, user.id);
  if (!check.ok) {
    throw new Error(check.error);
  }

  return supabase;
}

export async function updateUserProfile(
  userId: string,
  newName: string,
  newRole: string
): Promise<{ success: true }> {
  const action = "updateUserProfile";
  const trimmedName = newName.trim();
  if (!trimmedName) {
    throw new Error("الاسم مطلوب.");
  }

  if (!isAllowedRole(newRole)) {
    throw new Error("دور غير صالح.");
  }

  const supabase = await assertAdmin();

  const { data, error } = await supabase
    .from("users")
    .update({
      name: trimmedName,
      role: newRole,
    })
    .eq("id", userId)
    .select("id");

  assertMutationRows(action, data, error, { userId });

  revalidatePath("/system-admin/users");
  return { success: true };
}

export async function clearGlobalCacheAction(): Promise<{ success: true }> {
  await assertAdmin();
  revalidatePath("/", "layout");
  return { success: true };
}
