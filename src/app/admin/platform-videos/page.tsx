import { PlatformVideosManager } from "@/components/admin/PlatformVideosManager";
import { createClient } from "@/utils/supabase/server";

export default async function AdminPlatformVideosPage() {
  const supabase = await createClient();
  const { data: videos } = await supabase
    .from("videos")
    .select("id, title, description, thumbnail_url, video_url, duration, views_count, created_at")
    .eq("hosting_provider", "cloudinary")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">فيديوهات المنصة</h1>
        <p className="text-muted-foreground">
          إدارة الفيديوهات الحصرية المرفوعة على Cloudinary.
        </p>
      </div>
      <PlatformVideosManager videos={videos ?? []} />
    </div>
  );
}
