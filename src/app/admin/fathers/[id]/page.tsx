import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { Button } from "@/components/ui/button";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminFatherDetailPage({ params }: PageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: father, error } = await supabase
    .from("fathers")
    .select("id, name, bio, avatar_url")
    .eq("id", id)
    .maybeSingle();

  if (error || !father) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{father.name}</h1>
          <p className="text-muted-foreground">تفاصيل بطاقة الأب داخل لوحة التحكم.</p>
        </div>
        <Link href="/admin/fathers">
          <Button variant="outline">العودة لإدارة الآباء</Button>
        </Link>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="text-sm text-muted-foreground">المعرّف</dt>
            <dd className="font-mono text-sm">{father.id}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-sm text-muted-foreground">الصورة</dt>
            <dd className="text-sm">
              {father.avatar_url ? (
                <a
                  className="text-primary underline-offset-4 hover:underline"
                  href={father.avatar_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  فتح الصورة
                </a>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <dt className="text-sm text-muted-foreground">نبذة</dt>
            <dd className="whitespace-pre-wrap text-sm leading-relaxed">
              {father.bio || "—"}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

