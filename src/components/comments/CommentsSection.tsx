"use client";

import { useState, useEffect } from "react";
import { MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CommentItem } from "./CommentItem";
import { addComment } from "@/app/(main)/watch/[id]/actions";
import { createClient } from "@/utils/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

type Comment = {
  id: string;
  user_id: string;
  video_id: string;
  content: string;
  created_at: string;
  parent_comment_id: string | null;
  users: { name: string; avatar_url: string | null; avatar: string | null } | null;
};

type CommentsSectionProps = {
  comments: Comment[];
  videoId: string;
  user: any;
};

export function CommentsSection({ comments: initialComments, videoId, user }: CommentsSectionProps) {
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [replyingTo, setReplyingTo] = useState<{ id: string; name: string } | null>(null);
  const [commentContent, setCommentContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const supabase = createClient();

  // Separate top-level comments from replies
  const topLevelComments = comments.filter(c => !c.parent_comment_id);
  const repliesByParent = comments.reduce((acc, comment) => {
    if (comment.parent_comment_id) {
      if (!acc[comment.parent_comment_id]) {
        acc[comment.parent_comment_id] = [];
      }
      acc[comment.parent_comment_id].push(comment);
    }
    return acc;
  }, {} as Record<string, Comment[]>);

  // Realtime subscription for comments
  useEffect(() => {
    const channel: RealtimeChannel = supabase
      .channel(`comments:${videoId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "comments",
          filter: `video_id=eq.${videoId}`,
        },
        async (payload) => {
          const newComment = payload.new as Comment;
          
          // Always fetch user profile info before appending
          const { data: userData } = await supabase
            .from("users")
            .select("name, avatar_url, avatar")
            .eq("id", newComment.user_id)
            .single();
          
          if (userData) {
            newComment.users = userData;
          }
          
          setComments((prev) => [newComment, ...prev]);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "comments",
          filter: `video_id=eq.${videoId}`,
        },
        (payload) => {
          const updatedComment = payload.new as Comment;
          setComments((prev) =>
            prev.map((comment) =>
              comment.id === updatedComment.id ? updatedComment : comment
            )
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "comments",
          filter: `video_id=eq.${videoId}`,
        },
        (payload) => {
          const deletedCommentId = payload.old.id;
          setComments((prev) => prev.filter((comment) => comment.id !== deletedCommentId));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, videoId]);

  const handleMainCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim()) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("videoId", videoId);
      formData.append("content", commentContent);
      await addComment(formData);
      setCommentContent("");
      // Optimistic update - the realtime subscription will handle the actual update
    } catch (error) {
      console.error("Failed to add comment:", error);
      alert("فشل في إضافة التعليق");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || !replyingTo) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("videoId", videoId);
      formData.append("content", commentContent);
      formData.append("parentCommentId", replyingTo.id);
      await addComment(formData);
      setCommentContent("");
      setReplyingTo(null);
      // Optimistic update - the realtime subscription will handle the actual update
    } catch (error) {
      console.error("Failed to add reply:", error);
      alert("فشل في إضافة الرد");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border bg-card p-4">
      <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <MessageSquare className="size-5" />
        التعليقات ({comments.length})
      </h2>

      {/* Comment Input */}
      {user ? (
        <form onSubmit={replyingTo ? handleReplySubmit : handleMainCommentSubmit} className="mb-6 space-y-3">
          {replyingTo && (
            <div className="text-xs text-primary mb-1 flex items-center gap-1">
              <span>رد على</span>
              <span className="font-semibold">@{replyingTo.name}</span>
              <button
                type="button"
                onClick={() => {
                  setReplyingTo(null);
                  setCommentContent("");
                }}
                className="hover:text-destructive transition-colors"
              >
                <X className="size-3" />
              </button>
            </div>
          )}
          <Textarea
            value={commentContent}
            onChange={(e) => setCommentContent(e.target.value)}
            name="content"
            placeholder={replyingTo ? "أضف رداً..." : "أضف تعليقاً..."}
            className="min-h-[80px]"
            dir="rtl"
            maxLength={100}
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={isSubmitting || !commentContent.trim()}>
              {isSubmitting ? "جاري الإرسال..." : "إرسال"}
            </Button>
          </div>
        </form>
      ) : (
        <p className="mb-6 text-sm text-muted-foreground">
          <a href="/login" className="text-primary hover:underline">
            سجل دخول
          </a>{" "}
          لإضافة تعليق
        </p>
      )}

      {/* Comments List with Nested Replies */}
      <div className="space-y-4">
        {topLevelComments.length > 0 ? (
          topLevelComments.map((comment: Comment) => (
            <div key={comment.id} className="space-y-3">
              <CommentItem
                comment={comment}
                currentUserId={user?.id}
                videoId={videoId}
                onReplyClick={(id, name) => {
                  setReplyingTo({ id, name });
                  setCommentContent("");
                }}
              />
              {/* Nested Replies */}
              {repliesByParent[comment.id] && repliesByParent[comment.id].length > 0 && (
                <div className="space-y-3">
                  {repliesByParent[comment.id].map((reply: Comment) => (
                    <CommentItem
                      key={reply.id}
                      comment={reply}
                      currentUserId={user?.id}
                      videoId={videoId}
                      isReply={true}
                      replyingTo={{ id: comment.id, name: comment.users?.name || "مستخدم" }}
                    />
                  ))}
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="text-center text-muted-foreground py-8">
            لا توجد تعليقات بعد. كن أول من يعلق!
          </p>
        )}
      </div>
    </div>
  );
}
