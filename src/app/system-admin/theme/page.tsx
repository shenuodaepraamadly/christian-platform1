import { ThemeController } from "@/components/admin/ThemeController";
import { fetchPlatformTheme } from "@/lib/supabase/platform-settings";
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

export default async function SystemAdminThemePage() {
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  const { data: theme, error } = await fetchPlatformTheme(supabaseAdmin);

  if (error || !theme) {
    return (
      <p className="text-destructive">
        {error ?? "لم يتم العثور على إعدادات المنصة. نفّذ migration SQL أولاً."}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">مظهر المنصة</h1>
        <p className="text-muted-foreground">
          تحكم في ألوان الواجهة العامة (HSL بدون hsl()).
        </p>
      </div>
      <ThemeController settings={theme} />
    </div>
  );
}
