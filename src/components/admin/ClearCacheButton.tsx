"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { clearGlobalCacheAction } from "@/app/actions/admin-actions";
import { Button } from "@/components/ui/button";
import { throwIfDbError, toastDbPromise } from "@/lib/admin/db-toast";

const CLEAR_CACHE_TOAST = {
  loading: "جاري مسح الذاكرة المؤقتة...",
  success: "تم مسح الذاكرة المؤقتة وتحديث المنصة بنجاح!",
} as const;

export function ClearCacheButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClearCache() {
    startTransition(() => {
      void toastDbPromise(async () => {
        const result = await clearGlobalCacheAction();
        throwIfDbError(result);
        router.refresh();
        return result;
      }, CLEAR_CACHE_TOAST);
    });
  }

  return (
    <Button
      type="button"
      variant="destructive"
      disabled={pending}
      onClick={handleClearCache}
      className="gap-2"
    >
      <Trash2 className="size-4" aria-hidden />
      مسح الذاكرة المؤقتة (Clear Cache)
    </Button>
  );
}
