import Image from "next/image";
import Link from "next/link";
import { PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type VideoCardProps = {
  id: string;
  title: string;
  fatherName: string;
  thumbnail: string;
  duration: number;
  views: number;
  className?: string;
};

function formatViews(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(".0", "")} مليون مشاهدة`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(".0", "")} ألف مشاهدة`;
  }
  return `${count.toLocaleString("ar-EG")} مشاهدة`;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function VideoCard({
  id,
  title,
  fatherName,
  thumbnail,
  duration,
  views,
  className,
}: VideoCardProps) {
  return (
    <Link
      href={`/watch/${id}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl bg-card/50 backdrop-blur-sm border border-border shadow-sm ring-1 ring-border transition-all duration-300 hover:scale-[1.02] hover:bg-card/70 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        className
      )}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-muted">
        <Image
          src={thumbnail}
          alt={title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          priority
        />
        {/* Dark overlay with play icon on hover */}
        <div className="absolute inset-0 flex items-center justify-center bg-background/0 transition-colors duration-300 group-hover:bg-background/30">
          <PlayCircle className="size-12 text-foreground opacity-0 transition-all duration-300 group-hover:scale-110 group-hover:opacity-100" />
        </div>
        <span className="absolute bottom-2 left-2 rounded-md bg-background/80 px-2 py-0.5 text-xs font-medium text-foreground backdrop-blur-sm">
          {formatDuration(duration)}
        </span>
      </div>
      <div className="flex flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground">
          {title}
        </h3>
        <p className="text-xs text-muted-foreground">{fatherName}</p>
        <p className="text-xs text-muted-foreground">{formatViews(views)}</p>
      </div>
    </Link>
  );
}
