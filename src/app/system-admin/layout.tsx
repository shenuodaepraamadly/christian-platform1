import { redirect } from "next/navigation";
import { Toaster } from "sonner";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { getSystemAdminNavItems } from "@/lib/admin/navigation";
import { ThemeProvider } from "@/components/admin/ThemeProvider";
import { requireSystemAdmin } from "@/lib/supabase/auth-role";
import { fetchPlatformTheme } from "@/lib/supabase/platform-settings";
import { createClient } from "@/utils/supabase/server";

export default async function SystemAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check if user is banned
  const { data: userData } = await supabase
    .from("users")
    .select("is_banned")
    .eq("id", user.id)
    .single();

  if (userData?.is_banned) {
    redirect("/banned");
  }

  const access = await requireSystemAdmin(supabase, user.id);
  if (!access.ok) {
    redirect("/home");
  }

  const { data: theme } = await fetchPlatformTheme(supabase);

  return (
    <div dir="rtl" className="flex min-h-screen bg-muted/20">
      <ThemeProvider theme={theme} />
      <AdminSidebar
        title="مدير النظام"
        subtitle="المستخدمون والإعدادات العامة"
        items={getSystemAdminNavItems(access.role)}
      />
      <div className="flex min-h-screen flex-1 flex-col">
        <header className="border-b border-border bg-background/80 px-6 py-4 backdrop-blur">
          <p className="text-sm text-muted-foreground">
            صلاحية <span className="font-medium text-foreground">مدير النظام</span>
          </p>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
      <Toaster position="top-center" richColors dir="rtl" />
    </div>
  );
}
