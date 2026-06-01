import { UsersManagement } from "@/components/admin/UsersManagement";
import { fetchAdminUsers } from "@/lib/supabase/admin-users";
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

export default async function SystemAdminUsersPage() {
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  const { users, error } = await fetchAdminUsers(supabaseAdmin);

  return (
    <div className="space-y-6 bg-background text-foreground">
      <div>
        <h1 className="text-2xl font-bold">إدارة المستخدمين</h1>
        <p className="text-muted-foreground">
          عرض وتعديل حسابات المستخدمين ({users.length} حساب).
        </p>
      </div>
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        <UsersManagement users={users} />
      )}
    </div>
  );
}
