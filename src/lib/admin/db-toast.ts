import { toast } from "sonner";

type DbToastMessages = {
  loading: string;
  success: string;
};

/** Resolved server-action shape: success or `{ error: string }` (still a fulfilled promise). */
export type DbActionResult = { success?: boolean; error?: string };

export const SAVE_DB_TOAST: DbToastMessages = {
  loading: "جاري تحديث قاعدة البيانات...",
  success: "تم الحفظ بنجاح!",
};

export const DELETE_DB_TOAST: DbToastMessages = {
  loading: "جاري الحذف من قاعدة البيانات...",
  success: "تم الحذف بنجاح!",
};

function toastErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : "حدث خطأ غير متوقع.";
}

/** Throw before UI side-effects when a server action returned `{ error }` instead of rejecting. */
export function throwIfDbError<T>(res: T): T {
  if (
    res &&
    typeof res === "object" &&
    "error" in res &&
    typeof (res as DbActionResult).error === "string" &&
    (res as DbActionResult).error
  ) {
    throw new Error((res as DbActionResult).error);
  }
  return res;
}

export function toastDbPromise<T extends DbActionResult | void>(
  mutation: () => Promise<T>,
  messages: DbToastMessages = SAVE_DB_TOAST
) {
  return toast.promise(
    mutation().then(throwIfDbError),
    {
      loading: messages.loading,
      success: messages.success,
      error: toastErrorMessage,
    }
  );
}
