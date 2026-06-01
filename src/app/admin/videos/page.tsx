import { VideosManager } from "@/components/admin/VideosManager";
import { createClient } from "@/utils/supabase/server";

export default async function AdminVideosPage() {
  const supabase = await createClient();
  const [videos, fathers] = await Promise.all([
    supabase
      .from("videos")
      .select("id, title, category, is_published, thumbnail_url")
      .order("created_at", { ascending: false }),
    supabase.from("fathers").select("id, name").order("name"),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">إدارة الفيديوهات</h1>
        <p className="text-muted-foreground">
          إضافة عظات مع رابط الفيديو والصورة المصغرة.
        </p>
      </div>
      <VideosManager videos={videos.data ?? []} fathers={fathers.data ?? []} />
    </div>
  );
}
