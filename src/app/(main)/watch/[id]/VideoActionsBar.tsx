"use client";

import { useState, useTransition, useEffect } from "react";
import { ThumbsUp, Bookmark, Share2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleLike, toggleSave, recordWatchHistory } from "./actions";

type VideoActionsBarProps = {
  videoId: string;
  initialLikesCount: number;
  initialIsLiked: boolean;
  initialIsSaved: boolean;
  videoUrl: string;
};

export function VideoActionsBar({
  videoId,
  initialLikesCount,
  initialIsLiked,
  initialIsSaved,
  videoUrl,
}: VideoActionsBarProps) {
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [isSaved, setIsSaved] = useState(initialIsSaved);
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [isPending, startTransition] = useTransition();

  // Record watch history when component mounts
  useEffect(() => {
    startTransition(async () => {
      await recordWatchHistory(videoId);
    });
  }, [videoId]);

  const handleLike = () => {
    // Optimistic UI update
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);

    // Server action in background
    startTransition(async () => {
      const formData = new FormData();
      formData.append("videoId", videoId);
      const result = await toggleLike(formData);
      if (!result.success) {
        // Revert optimistic update on error
        setIsLiked(isLiked);
        setLikesCount(prev => isLiked ? prev + 1 : prev - 1);
      }
    });
  };

  const handleSave = () => {
    // Optimistic UI update
    setIsSaved(!isSaved);

    // Server action in background
    startTransition(async () => {
      const formData = new FormData();
      formData.append("videoId", videoId);
      const result = await toggleSave(formData);
      if (!result.success) {
        // Revert optimistic update on error
        setIsSaved(isSaved);
      }
    });
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";

    if (navigator.share) {
      try {
        await navigator.share({
          title: "شاهد هذا الفيديو",
          url: shareUrl,
        });
      } catch (error) {
        // User cancelled or error occurred
        console.error("Share error:", error);
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(shareUrl);
        alert("تم نسخ رابط الفيديو إلى الحافظة");
      } catch (error) {
        alert("فشل نسخ الرابط");
      }
    }
  };

  const handleDownload = () => {
    // Create a temporary link to trigger download
    const link = document.createElement("a");
    link.href = videoUrl;
    link.download = `video-${videoId}.mp4`;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex items-center gap-2">
      {/* Like Button */}
      <Button
        variant={isLiked ? "secondary" : "ghost"}
        size="sm"
        className="gap-2 rounded-full"
        onClick={handleLike}
        disabled={isPending}
      >
        <ThumbsUp
          className={`size-4 ${isLiked ? "fill-primary text-primary" : ""}`}
        />
        <span>{likesCount.toLocaleString("ar-EG")}</span>
      </Button>

      {/* Save Button */}
      <Button
        variant={isSaved ? "secondary" : "ghost"}
        size="sm"
        className="gap-2 rounded-full"
        onClick={handleSave}
        disabled={isPending}
      >
        <Bookmark
          className={`size-4 ${isSaved ? "fill-primary text-primary" : ""}`}
        />
        <span>حفظ</span>
      </Button>

      {/* Share Button */}
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 rounded-full"
        onClick={handleShare}
      >
        <Share2 className="size-4" />
        <span>مشاركة</span>
      </Button>

      {/* Download Button */}
      <Button
        variant="ghost"
        size="sm"
        className="gap-2 rounded-full"
        onClick={handleDownload}
      >
        <Download className="size-4" />
        <span>تحميل</span>
      </Button>
    </div>
  );
}
