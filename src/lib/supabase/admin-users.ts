import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseErrorMessage } from "@/lib/supabase/resolve-relation";

export type AdminUserRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  followers_count: number;
  following_count: number;
};

type UserDbRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string;
  followers_count: number | null;
  following_count: number | null;
};

function mapUserRow(row: UserDbRow): AdminUserRow {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    followers_count: row.followers_count ?? 0,
    following_count: row.following_count ?? 0,
  };
}

export async function fetchAdminUsers(
  supabase: SupabaseClient
): Promise<{
  users: AdminUserRow[];
  error: string | null;
}> {
  const { data, error } = await supabase
    .from("users")
    .select(
      "id, full_name, email, role, followers_count, following_count"
    )
    .order("full_name", { ascending: true, nullsFirst: false });

  if (error) {
    return { users: [], error: getSupabaseErrorMessage(error) };
  }

  return {
    users: ((data ?? []) as UserDbRow[]).map(mapUserRow),
    error: null,
  };
}

export async function fetchAdminUsersPage(
  supabase: SupabaseClient,
  _options: { page: number; search?: string }
): Promise<{
  users: AdminUserRow[];
  total: number;
  error: string | null;
}> {
  const { users, error } = await fetchAdminUsers(supabase);
  return { users, total: users.length, error };
}

export const ADMIN_USERS_PAGE_SIZE = 10;
