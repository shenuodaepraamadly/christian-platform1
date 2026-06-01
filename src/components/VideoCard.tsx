import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Eye, Clock, PlayCircle } from "lucide-react";

export type VideoCardProps = {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  video_url: string;
  duration: number | null;
  views_count: number | null;
  created_at: string;
  fatherName?: string;
};

export function VideoCard({ video }: { video: VideoCardProps }) {
  const timeAgo = getTimeAgo(new Date(video.created_at));
  const duration = video.duration
    ? `${Math.floor(video.duration / 60)}:${(video.duration % 60).toString().padStart(2, "0")}`
    : null;

  return (
    <Link
      href={`/watch/${video.id}`}
      className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl"
    >
      <Card className="group overflow-hidden bg-card/50 backdrop-blur-sm border border-border transition-all duration-300 hover:scale-[1.02] hover:bg-card/70 hover:shadow-lg">
        <div className="relative aspect-video overflow-hidden bg-muted">
          {video.thumbnail_url ? (
            <Image
              src={video.thumbnail_url}
              alt={video.title ?? "فيديو"}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
              <PlayCircle className="size-12" />
            </div>
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-background/0 transition-colors duration-300 group-hover:bg-background/30">
            <PlayCircle className="size-12 text-foreground opacity-0 transition-all duration-300 group-hover:scale-110 group-hover:opacity-100" />
          </div>
          {duration && (
            <div className="absolute bottom-2 left-2 rounded bg-background/80 px-2 py-1 text-xs text-foreground">
              {duration}
            </div>
          )}
        </div>
        <CardContent className="p-4">
          <h3 className="mb-2 line-clamp-2 font-semibold text-foreground">
            {video.title ?? "بدون عنوان"}
          </h3>
          {video.fatherName && (
            <p className="mb-2 text-sm text-muted-foreground">
              {video.fatherName}
            </p>
          )}
          {video.description && (
            <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
              {video.description}
            </p>
          )}
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            {video.views_count !== null && (
              <div className="flex items-center gap-1">
                <Eye className="size-3" />
                <span>{formatViewCount(video.views_count)}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Clock className="size-3" />
              <span>{timeAgo}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function getTimeAgo(date: Date): string {
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  const intervals = {
    سنة: 31536000,
    شهر: 2592000,
    أسبوع: 604800,
    يوم: 86400,
    ساعة: 3600,
    دقيقة: 60,
  };

  for (const [unit, secondsInUnit] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / secondsInUnit);
    if (interval >= 1) {
      return `منذ ${interval} ${unit}${interval > 1 ? "" : ""}`;
    }
  }

  return "منذ لحظات";
}

function formatViewCount(count: number): string {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  }
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K`;
  }
  return count.toString();
}

export default VideoCard;