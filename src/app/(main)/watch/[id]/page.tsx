import { notFound, redirect } from "next/navigation";
import { Eye, Calendar, User as UserIcon, MessageSquare } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/utils/supabase/server";
import { InteractiveVideoPlayer } from "@/components/video/InteractiveVideoPlayer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toggleLike, toggleSave, deleteComment, addComment, editComment, reportComment } from "./actions";
import { VideoActionsBar } from "./VideoActionsBar";
import { CommentsSection } from "@/components/comments/CommentsSection";

type PageProps = {
  params: Promise<{ id: string }>;
};

type VideoWithFather = {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  duration: number | null;
  views_count: number | null;
  created_at: string;
  father_id: string | null;
  fathers: { id: string; name: string; image_url: string | null } | null;
};

type RelatedVideo = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: number | null;
  views_count: number | null;
  created_at: string;
  fathers: { id: string; name: string; image_url: string | null } | null;
};

type Comment = {
  id: string;
  user_id: string;
  video_id: string;
  content: string;
  created_at: string;
  parent_comment_id: string | null;
  users: { name: string; avatar_url: string | null; avatar: string | null } | null;
};

function formatViewCount(count: number | null): string {
  if (!count) return "0 مشاهدة";
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(".0", "")} مليون مشاهدة`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(".0", "")} ألف مشاهدة`;
  }
  return `${count.toLocaleString("ar-EG")} مشاهدة`;
}

function getTimeAgo(dateString: string): string {
  const date = new Date(dateString);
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
      return `منذ ${interval} ${unit}`;
    }
  }

  return "منذ لحظات";
}

function getYouTubeId(url: string): string | null {
  if (!url) return null;

  // Match standard YouTube URLs (youtube.com/watch?v=...)
  const standardMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/);
  if (standardMatch) return standardMatch[1];

  return null;
}

export default function WatchPage({ params }: PageProps) {
  return <WatchPageContent params={params} />;
}

async function WatchPageContent({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  // Get current user and redirect if not authenticated
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect('/login');
  }

  // Get video data with father info
  const { data: video, error } = await supabase
    .from("videos")
    .select("*, fathers(*)")
    .eq("id", id)
    .eq("is_published", true)
    .single();

  if (error || !video) {
    notFound();
  }

  const videoWithFather = video as VideoWithFather;

  // Check if video is YouTube
  const youtubeId = getYouTubeId(videoWithFather.video_url);

  // Get user's like/save status
  let initialIsLiked = false;
  let initialIsSaved = false;

  if (user) {
    const [likeData, saveData] = await Promise.all([
      supabase
        .from("likes")
        .select("id")
        .eq("user_id", user.id)
        .eq("video_id", id)
        .single(),
      supabase
        .from("saved")
        .select("id")
        .eq("user_id", user.id)
        .eq("video_id", id)
        .single(),
    ]);

    initialIsLiked = !!likeData.data;
    initialIsSaved = !!saveData.data;
  }

  // Get likes count
  const { count: likesCount } = await supabase
    .from("likes")
    .select("*", { count: "exact", head: true })
    .eq("video_id", id);

  // Get related videos (excluding current video)
  const { data: relatedVideos } = await supabase
    .from("videos")
    .select("*, fathers(*)")
    .neq("id", id)
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(8);

  // Get comments with user profile data
  const { data: comments } = await supabase
    .from("comments")
    .select("*, users(name, avatar_url, avatar)")
    .eq("video_id", id)
    .order("created_at", { ascending: false });

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-4">
            {/* Video Player */}
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black shadow-lg">
              {youtubeId ? (
                // YouTube Video - Render iframe
                <iframe
                  src={`https://www.youtube.com/embed/${youtubeId}`}
                  title={videoWithFather.title}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                // Cloudinary Video - Render HTML5 video player
                <InteractiveVideoPlayer
                  videoId={videoWithFather.id}
                  videoUrl={videoWithFather.video_url}
                  thumbnailUrl={videoWithFather.thumbnail_url}
                  initialIsLiked={initialIsLiked}
                  initialIsSaved={initialIsSaved}
                />
              )}
            </div>

            {/* Video Title */}
            <h1 className="text-xl font-bold text-foreground sm:text-2xl">
              {videoWithFather.title}
            </h1>

            {/* Meta Bar - Father Info + Actions */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              {/* Father/Author Info */}
              <div className="flex items-center gap-3">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-full bg-muted ring-2 ring-background">
                  {videoWithFather.fathers?.image_url ? (
                    <Image
                      src={videoWithFather.fathers.image_url}
                      alt={videoWithFather.fathers?.name ?? "أب"}
                      fill
                      sizes="48px"
                      className="object-cover"
                      priority
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
                      <UserIcon className="size-6" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    {videoWithFather.fathers?.name ?? "منصة المسيحية"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {formatViewCount(videoWithFather.views_count)}
                  </p>
                </div>
              </div>

              {/* Action Buttons - New VideoActionsBar */}
              <VideoActionsBar
                videoId={videoWithFather.id}
                initialLikesCount={likesCount || 0}
                initialIsLiked={initialIsLiked}
                initialIsSaved={initialIsSaved}
                videoUrl={videoWithFather.video_url}
              />
            </div>

            {/* Description Box */}
            <div className="rounded-xl bg-secondary/50 p-4">
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-3">
                <div className="flex items-center gap-1.5">
                  <Eye className="size-4" />
                  <span>{formatViewCount(videoWithFather.views_count)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="size-4" />
                  <span>{getTimeAgo(videoWithFather.created_at)}</span>
                </div>
              </div>
              {videoWithFather.description && (
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                  {videoWithFather.description}
                </p>
              )}
            </div>

            {/* Comments Section */}
            <CommentsSection
              comments={comments || []}
              videoId={id}
              user={user}
            />
          </div>

          {/* Sidebar - Related Videos */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 space-y-4 lg:sticky">
              <h2 className="text-lg font-semibold text-foreground">
                فيديوهات ذات صلة
              </h2>
              <div className="space-y-3">
                {relatedVideos && relatedVideos.length > 0 ? (
                  relatedVideos.map((relatedVideo: RelatedVideo) => (
                    <Link
                      key={relatedVideo.id}
                      href={`/watch/${relatedVideo.id}`}
                      className="group flex gap-3 rounded-lg hover:bg-secondary/50 transition-colors p-2"
                    >
                      {/* Thumbnail */}
                      <div className="relative aspect-video w-32 sm:w-40 shrink-0 overflow-hidden rounded-lg bg-muted">
                        {relatedVideo.thumbnail_url ? (
                          <Image
                            src={relatedVideo.thumbnail_url}
                            alt={relatedVideo.title ?? "فيديو"}
                            fill
                            sizes="(max-width: 640px) 128px, 160px"
                            className="object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
                            <UserIcon className="size-8" />
                          </div>
                        )}
                        {relatedVideo.duration && (
                          <div className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-xs text-white">
                            {Math.floor(relatedVideo.duration / 60)}:{(relatedVideo.duration % 60).toString().padStart(2, "0")}
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex flex-col justify-between flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                          {relatedVideo.title ?? "بدون عنوان"}
                        </h3>
                        <div className="mt-1">
                          <p className="text-xs text-muted-foreground">
                            {relatedVideo.fathers?.name ?? "منصة المسيحية"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatViewCount(relatedVideo.views_count)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {getTimeAgo(relatedVideo.created_at)}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p className="text-sm">لا توجد فيديوهات ذات صلة</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
