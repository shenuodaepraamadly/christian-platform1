import { createClient } from "@/utils/supabase/server";
import { VideoCard } from "@/components/ui/VideoCard";
import { Video } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const PLACEHOLDER_THUMBNAIL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360' viewBox='0 0 640 360'%3E%3Crect fill='%23e2e8f0' width='640' height='360'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='20'%3Eفيديو%3C/text%3E%3C/svg%3E";

type VideoWithFather = {
  id: string;
  title: string | null;
  thumbnail_url: string | null;
  duration: number | null;
  views_count: number | null;
  fathers: { name: string; image_url: string | null } | { name: string; image_url: string | null }[] | null;
};

function resolveFatherName(
  fathers: VideoWithFather["fathers"]
): string {
  if (!fathers) return "منصة المسيحية";
  if (Array.isArray(fathers)) {
    return (fathers[0] as { name: string })?.name ?? "منصة المسيحية";
  }
  return (fathers as { name: string }).name ?? "منصة المسيحية";
}

export default async function OurVideosPage() {
  const supabase = await createClient();
  const { data: videos } = await supabase
    .from("videos")
    .select("id, title, description, thumbnail_url, video_url, duration, views_count, created_at, fathers(name, image_url)")
    .eq("hosting_provider", "cloudinary")
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
        <h1 className="text-3xl font-bold">فيديوهاتنا</h1>
        <p className="mt-2 text-muted-foreground">
          فيديوهات حصرية منصة المسيحية
        </p>
      </div>

      {!videos || videos.length === 0 ? (
        <Card>
          <CardContent className="flex min-h-[400px] flex-col items-center justify-center p-12">
            <Video className="size-16 text-muted-foreground/50 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">
              لم يتم رفع فيديوهات حصرية بعد
            </p>
            <p className="text-sm text-muted-foreground/70 mt-2">
              سيتم إضافة فيديوهات جديدة قريباً
            </p>
          </CardContent>
        </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {videos?.map((video) => (
              <VideoCard
                key={video.id}
                id={video.id}
                title={video.title ?? "بدون عنوان"}
                fatherName={resolveFatherName(video.fathers)}
                thumbnail={video.thumbnail_url ?? PLACEHOLDER_THUMBNAIL}
                duration={video.duration ?? 0}
                views={video.views_count ?? 0}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
