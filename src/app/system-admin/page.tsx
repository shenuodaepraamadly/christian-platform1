import Link from "next/link";
import { Palette, UserCog, Users } from "lucide-react";
import { ClearCacheButton } from "@/components/admin/ClearCacheButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/utils/supabase/server";
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

export default async function SystemAdminOverviewPage() {
  const supabase = await createClient();

  // Use admin client to bypass RLS for platform_settings
  const supabaseAdmin = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const [users, employees, settings] = await Promise.all([
    supabase.from("users").select("id", { count: "exact", head: true }),
    supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("role", "employee"),
    supabaseAdmin.from("platform_settings").select("id").limit(1).maybeSingle(),
  ]);

  const links = [
    {
      label: "المستخدمون",
      count: users.count ?? 0,
      href: "/system-admin/users",
      icon: Users,
    },
    {
      label: "الموظفون",
      count: employees.count ?? 0,
      href: "/system-admin/employees",
      icon: UserCog,
    },
    {
      label: "إعدادات الألوان",
      count: settings.data ? 1 : 0,
      href: "/system-admin/theme",
      icon: Palette,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">مدير النظام</h1>
        <p className="text-muted-foreground">
          إدارة المستخدمين، صلاحيات الموظفين، ومظهر المنصة.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">أدوات النظام</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            مسح ذاكرة التخزين المؤقت لصفحات المنصة عند ظهور بيانات قديمة بعد
            التحديثات.
          </p>
          <ClearCacheButton />
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="transition-shadow hover:shadow-md">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-base font-medium">
                    {item.label}
                  </CardTitle>
                  <Icon className="size-5 text-primary" />
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{item.count}</p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
