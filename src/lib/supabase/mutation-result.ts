import type { PostgrestError } from "@supabase/supabase-js";

export type MutationResult = { success: true } | { error: string };

export function mutationSuccess(): MutationResult {
  return { success: true };
}

export function logSupabaseMutationError(
  action: string,
  error: PostgrestError | null,
  context?: Record<string, unknown>
) {
  console.error(`[${action}] Supabase mutation failed:`, error, context ?? "");
}

export function mutationError(
  action: string,
  error: PostgrestError | null,
  context?: Record<string, unknown>
): MutationResult {
  logSupabaseMutationError(action, error, context);

  if (!error?.message) {
    return { error: "تعذّر تنفيذ العملية. حاول مرة أخرى." };
  }

  const msg = error.message.toLowerCase();
  if (
    msg.includes("row-level security") ||
    msg.includes("violates row-level security")
  ) {
    console.error(
      `[${action}] RLS policy blocked this mutation. Review Supabase policies for system_admin / content_admin.`,
      context ?? ""
    );
    return {
      error: `رفضت قاعدة البيانات العملية (RLS): ${error.message}`,
    };
  }

  if (msg.includes("fetch failed") || msg.includes("network")) {
    return {
      error: "تعذّر الاتصال بالخادم. تحقق من الشبكة وحاول مرة أخرى.",
    };
  }

  return { error: error.message };
}

export const RLS_NO_ROWS_MESSAGE =
  "لم يتم التعديل: الصلاحيات تمنع ذلك (RLS).";

export function noRowsAffected(
  action: string,
  context?: Record<string, unknown>
): MutationResult {
  console.error(
    `[${action}] Mutation returned 0 rows — likely RLS block or missing record.`,
    context ?? ""
  );
  return {
    error: RLS_NO_ROWS_MESSAGE,
  };
}

export function assertMutationRows(
  action: string,
  data: { id: string }[] | null,
  error: PostgrestError | null,
  context?: Record<string, unknown>
): void {
  if (error) {
    const result = mutationError(action, error, context);
    if ("error" in result) {
      throw new Error(result.error);
    }
  }

  if (!data || data.length === 0) {
    console.error(
      `[${action}] Mutation returned 0 rows — likely RLS block or missing record.`,
      context ?? ""
    );
    throw new Error(RLS_NO_ROWS_MESSAGE);
  }
}
