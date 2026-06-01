import Link from "next/link";
import { BookOpen, Church, Tags, Video } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/utils/supabase/server";

export default async function ContentAdminOverviewPage() {
  const supabase = await createClient();

  const [fathers, categories, books, videos] = await Promise.all([
    supabase.from("fathers").select("id", { count: "exact", head: true }),
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase.from("books").select("id", { count: "exact", head: true }),
    supabase.from("videos").select("id", { count: "exact", head: true }),
  ]);

  const stats = [
    {
      label: "الآباء",
      count: fathers.count ?? 0,
      href: "/admin/fathers",
      icon: Church,
    },
    {
      label: "التصنيفات",
      count: categories.count ?? 0,
      href: "/admin/categories",
      icon: Tags,
    },
    {
      label: "الكتب",
      count: books.count ?? 0,
      href: "/admin/books",
      icon: BookOpen,
    },
    {
      label: "الفيديوهات",
      count: videos.count ?? 0,
      href: "/admin/videos",
      icon: Video,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">لوحة المحتوى</h1>
        <p className="text-muted-foreground">
          إدارة الآباء والكتب والفيديوهات المنشورة على المنصة.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => {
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
