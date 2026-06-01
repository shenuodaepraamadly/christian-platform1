"use client";

import { useTransition } from "react";
import { deleteReportedComment, dismissReport } from "@/app/actions/content-actions";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface ReportActionButtonsProps {
  reportId: string;
  commentId: string;
}

export default function ReportActionButtons({
  reportId,
  commentId,
}: ReportActionButtonsProps) {
  const [isPending, startTransition] = useTransition();

  const handleDismiss = () => {
    startTransition(async () => {
      await dismissReport(reportId);
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      await deleteReportedComment(commentId);
    });
  };

  return (
    <div className="flex gap-2">
      <Button
        variant="destructive"
        size="sm"
        onClick={handleDelete}
        disabled={isPending}
      >
        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        حذف التعليق
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={handleDismiss}
        disabled={isPending}
      >
        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        تجاهل
      </Button>
    </div>
  );
}
