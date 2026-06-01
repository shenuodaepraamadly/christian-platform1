"use client";

import { useState } from "react";
import Image from "next/image";
import { User as UserIcon, X, Check, Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { editComment, deleteComment, addComment } from "@/app/(main)/watch/[id]/actions";
import { ReportModal } from "./ReportModal";

type CommentItemProps = {
  comment: {
    id: string;
    user_id: string;
    video_id: string;
    content: string;
    created_at: string;
    parent_comment_id: string | null;
    users: { name: string; avatar_url: string | null; avatar: string | null } | null;
  };
  currentUserId: string | undefined;
  videoId: string;
  isReply?: boolean;
  replyingTo?: { id: string; name: string } | null;
  onReplyClick?: (commentId: string, userName: string) => void;
  onCancelReply?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
};

export function CommentItem({
  comment,
  currentUserId,
  videoId,
  isReply = false,
  replyingTo = null,
  onReplyClick,
  onCancelReply,
  onEdit,
  onDelete,
}: CommentItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [isReplying, setIsReplying] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  const isOwner = currentUserId === comment.user_id;

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editContent.trim()) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("commentId", comment.id);
      formData.append("content", editContent);
      await editComment(formData);
      setIsEditing(false);
      // Realtime subscription will handle the update
      if (onEdit) onEdit();
    } catch (error) {
      console.error("Failed to edit comment:", error);
      toast.error("فشل في تعديل التعليق");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("هل أنت متأكد من حذف هذا التعليق؟")) return;

    try {
      const formData = new FormData();
      formData.append("commentId", comment.id);
      await deleteComment(formData);
      // Realtime subscription will handle the deletion
      if (onDelete) onDelete();
    } catch (error) {
      console.error("Failed to delete comment:", error);
      toast.error("فشل في حذف التعليق");
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim()) return;

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("videoId", videoId);
      formData.append("content", replyContent);
      formData.append("parentCommentId", comment.id);
      await addComment(formData);
      setReplyContent("");
      setIsReplying(false);
      // Realtime subscription will handle the new reply
    } catch (error) {
      console.error("Failed to add reply:", error);
      toast.error("فشل في إضافة الرد");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplyClick = () => {
    if (onReplyClick) {
      onReplyClick(comment.id, comment.users?.name || "مستخدم");
    } else {
      setIsReplying(true);
    }
  };

  const handleReportSubmit = async (reason: string, customReason?: string) => {
    if (!currentUserId) {
      toast.error("يجب تسجيل الدخول للإبلاغ عن تعليق");
      return;
    }

    setIsSubmittingReport(true);
    try {
      const response = await fetch("/api/reports/comment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          commentId: comment.id,
          reportedId: comment.user_id,
          reason,
          customReason,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        if (response.status === 409) {
          toast.warning(error.error || "لقد قمت بالإبلاغ عن هذا التعليق مسبقاً");
        } else {
          throw new Error(error.error || "فشل في إرسال الإبلاغ");
        }
      } else {
        toast.success("تم إرسال الإبلاغ بنجاح للإدارة");
      }
    } catch (error) {
      console.error("Failed to submit report:", error);
      toast.error("فشل في إرسال الإبلاغ");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const formatTimeAgo = (dateString: string): string => {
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
  };

  return (
    <div className={`${isReply ? "mr-12" : ""} flex gap-3`} dir="rtl">
      {/* Avatar */}
      <div className="relative size-10 shrink-0 overflow-hidden rounded-full bg-muted">
        {comment.users?.avatar_url || comment.users?.avatar ? (
          <Image
            src={comment.users.avatar_url || comment.users.avatar || ""}
            alt={comment.users.name || "مستخدم"}
            fill
            sizes="40px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
            <UserIcon className="size-5" />
          </div>
        )}
      </div>

      {/* Comment Content */}
      <div className="flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center gap-2 mb-1">
          <span className="font-semibold text-foreground text-sm">
            {comment.users?.name || "مستخدم"}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatTimeAgo(comment.created_at)}
          </span>
        </div>

        {/* Replying to indicator */}
        {replyingTo && (
          <div className="text-xs text-primary mb-1 flex items-center gap-1">
            <span>رد على</span>
            <span className="font-semibold">@{replyingTo.name}</span>
            {onCancelReply && (
              <button
                onClick={onCancelReply}
                className="hover:text-destructive transition-colors"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        )}

        {/* Comment Text or Edit Form */}
        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="space-y-2">
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="min-h-[80px] text-sm"
              dir="rtl"
              maxLength={100}
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || !editContent.trim()}
              >
                {isSubmitting ? "جاري الحفظ..." : "حفظ"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setEditContent(comment.content);
                }}
                disabled={isSubmitting}
              >
                إلغاء
              </Button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-foreground break-words" dir="rtl">
            {comment.content}
          </p>
        )}

        {/* Actions */}
        <div className="mt-2 flex gap-3 text-xs text-muted-foreground">
          {/* Edit button - only for comment owner */}
          {isOwner && !isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="hover:text-foreground transition-colors"
            >
              تعديل
            </button>
          )}

          {/* Delete button - only for comment owner */}
          {isOwner && (
            <button
              onClick={handleDelete}
              className="hover:text-destructive transition-colors"
            >
              حذف
            </button>
          )}

          {/* Reply button - hide for own comments */}
          {!isOwner && !isReplying && (
            <button
              onClick={handleReplyClick}
              className="hover:text-foreground transition-colors"
            >
              رد
            </button>
          )}

          {/* Report button - hide for own comments */}
          {!isOwner && currentUserId && (
            <button
              onClick={() => setIsReportModalOpen(true)}
              className="hover:text-destructive transition-colors flex items-center gap-1"
            >
              <Flag className="size-3" />
              إبلاغ
            </button>
          )}
        </div>

        {/* Inline Reply Form */}
        {isReplying && (
          <form onSubmit={handleReplySubmit} className="mt-3 space-y-2">
            <div className="text-xs text-primary mb-1 flex items-center gap-1">
              <span>رد على</span>
              <span className="font-semibold">@{comment.users?.name || "مستخدم"}</span>
              <button
                type="button"
                onClick={() => {
                  setIsReplying(false);
                  setReplyContent("");
                }}
                className="hover:text-destructive transition-colors"
              >
                <X className="size-3" />
              </button>
            </div>
            <Textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="أضف رداً..."
              className="min-h-[80px] text-sm"
              dir="rtl"
              maxLength={100}
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || !replyContent.trim()}
              >
                {isSubmitting ? "جاري الإرسال..." : "إرسال"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setIsReplying(false);
                  setReplyContent("");
                }}
                disabled={isSubmitting}
              >
                إلغاء
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Report Modal */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSubmit={handleReportSubmit}
        isSubmitting={isSubmittingReport}
      />
    </div>
  );
}
