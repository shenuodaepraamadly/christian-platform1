"use client";

import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Quote, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";

interface InteractiveVideoPlayerProps {
  videoId: string;
  videoUrl: string;
  thumbnailUrl?: string | null;
  initialIsLiked?: boolean;
  initialIsSaved?: boolean;
  onLike?: () => void;
  onSave?: () => void;
}

interface Quote {
  id: string;
  text: string;
  timestamp: number;
  created_at: string;
}

export function InteractiveVideoPlayer({
  videoId,
  videoUrl,
  thumbnailUrl,
  initialIsLiked = false,
  initialIsSaved = false,
  onLike,
  onSave,
}: InteractiveVideoPlayerProps) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false);
  const [quoteText, setQuoteText] = useState("");
  const [displayTimestamp, setDisplayTimestamp] = useState("");
  const [rawTimestamp, setRawTimestamp] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewCounted, setViewCounted] = useState(false);
  const [quotes, setQuotes] = useState<Quote[]>([]);

  // Fetch quotes when videoId changes
  useEffect(() => {
    async function fetchQuotes() {
      if (!videoId) return;

      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("quotes")
          .select("*")
          .eq("video_id", videoId)
          .order("created_at", { ascending: false });

        if (error) {
          console.error("Error fetching quotes:", error);
        } else {
          setQuotes(data || []);
        }
      } catch (error) {
        console.error("Failed to fetch quotes:", error);
      }
    }

    fetchQuotes();
  }, [videoId]);

  // Increment view count when video starts playing
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const handlePlay = () => {
      if (!viewCounted) {
        setViewCounted(true);
        // Increment view count in background
        fetch("/api/views", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ videoId }),
        }).catch((error) => {
          console.error("Failed to increment view count:", error);
        });
      }
    };

    videoElement.addEventListener("play", handlePlay);
    return () => {
      videoElement.removeEventListener("play", handlePlay);
    };
  }, [videoId, viewCounted]);

  function formatTimestamp(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  function handleAddQuote() {
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime;
      const rawSeconds = Math.floor(currentTime);
      setRawTimestamp(rawSeconds);
      setDisplayTimestamp(formatTimestamp(rawSeconds));
      setQuoteText("");
      setQuoteDialogOpen(true);
    }
  }

  function handleSeekToTimestamp(timestamp: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = timestamp;
      videoRef.current.play();
    }
  }

  async function handleQuoteSubmit() {
    if (!quoteText.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          videoId,
          text: quoteText.trim(),
          timestamp: rawTimestamp,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        const newQuote: Quote = {
          id: result.data?.id || Date.now().toString(),
          text: quoteText.trim(),
          timestamp: rawTimestamp,
          created_at: new Date().toISOString(),
        };
        setQuotes([newQuote, ...quotes]);

        setQuoteDialogOpen(false);
        setQuoteText("");
      } else {
        const errorData = await response.json();
        console.error("Quote creation failed:", errorData);
        alert(`فشل إنشاء الاقتباس: ${errorData.error || "حدث خطأ غير متوقع"}`);
      }
    } catch (error) {
      console.error("Failed to create quote:", error);
      alert("فشل إنشاء الاقتباس: حدث خطأ غير متوقع");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Video Player */}
      <div className="overflow-hidden rounded-xl bg-background shadow-2xl">
        <div className="relative aspect-video w-full">
          {videoUrl ? (
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              className="h-full w-full"
              poster={thumbnailUrl || undefined}
              preload="metadata"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-muted text-muted-foreground">
              <p className="text-lg">لا يتوفر فيديو</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Quote Button */}
      <Dialog open={quoteDialogOpen} onOpenChange={setQuoteDialogOpen}>
        <DialogTrigger asChild>
          <Button variant="default" size="sm" className="gap-2" onClick={handleAddQuote}>
            <Quote className="size-4" />
            <span>إضافة اقتباس</span>
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>إضافة اقتباس</DialogTitle>
            <DialogDescription className="hidden">
              اكتب الاقتباس الذي تريد حفظه من هذا الفيديو
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-base font-semibold">التوقيت</Label>
              <p className="mt-1 text-2xl font-bold text-primary">{displayTimestamp}</p>
            </div>
            <div>
              <Label htmlFor="quote-text" className="text-base font-semibold">
                نص الاقتباس
              </Label>
              <Textarea
                id="quote-text"
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="اكتب الاقتباس هنا..."
                className="mt-1 min-h-[120px] text-base"
                dir="rtl"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setQuoteDialogOpen(false)}
                disabled={isSubmitting}
              >
                إلغاء
              </Button>
              <Button
                onClick={handleQuoteSubmit}
                disabled={!quoteText.trim() || isSubmitting}
              >
                {isSubmitting ? "جاري الحفظ..." : "حفظ الاقتباس"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* My Quotes Section */}
      {quotes.length > 0 && (
        <div className="rounded-lg border bg-card p-4">
          <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
            <Quote className="size-5 text-primary" />
            ملاحظاتي واقتباساتي
          </h3>
          <div className="space-y-3">
            {quotes.map((quote) => (
              <div
                key={quote.id}
                className="flex items-start gap-3 rounded-lg bg-muted/50 p-3 transition-colors hover:bg-muted/80"
              >
                <div className="flex-1">
                  <p className="text-sm leading-relaxed text-foreground" dir="rtl">
                    {quote.text}
                  </p>
                </div>
                <Badge
                  variant="secondary"
                  className="cursor-pointer gap-1 hover:bg-primary hover:text-primary-foreground transition-colors"
                  onClick={() => handleSeekToTimestamp(quote.timestamp)}
                >
                  <Play className="size-3" />
                  {formatTimestamp(quote.timestamp)}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
