"use client";

import { Button } from "@/components/ui/button";
import { AlertTriangle, ShieldCheck, Ban } from "lucide-react";

interface ModerationActionsProps {
  reportId: string;
  commentId: string;
  reportedUserId: string;
  isBanned: boolean;
  currentStatus: string;
}

export function ModerationActions({
  reportId,
  commentId,
  reportedUserId,
  isBanned,
  currentStatus,
}: ModerationActionsProps) {
  return (
    <div className="flex items-center gap-1">
      <form action={`/api/moderation/warn`} method="POST" className="inline">
        <input type="hidden" name="reportId" value={reportId} />
        <input type="hidden" name="reportedUserId" value={reportedUserId} />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          className="h-8 px-2 text-xs bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100"
        >
          <AlertTriangle className="size-3 ml-1" />
          تحذير
        </Button>
      </form>

      <form action={`/api/moderation/ban`} method="POST" className="inline">
        <input type="hidden" name="reportedUserId" value={reportedUserId} />
        <Button
          type="submit"
          size="sm"
          variant={isBanned ? "outline" : "destructive"}
          className="h-8 px-2 text-xs"
        >
          {isBanned ? (
            <>
              <ShieldCheck className="size-3 ml-1" />
              فك البند
            </>
          ) : (
            <>
              <Ban className="size-3 ml-1" />
              بند حساب
            </>
          )}
        </Button>
      </form>

      <form action={`/api/moderation/dismiss`} method="POST" className="inline">
        <input type="hidden" name="reportId" value={reportId} />
        <Button
          type="submit"
          size="sm"
          variant="ghost"
          className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          تجاهل
        </Button>
      </form>
    </div>
  );
}
