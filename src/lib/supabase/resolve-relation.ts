/** PostgREST may return a joined row as object or single-element array. */
export function resolveRelation<T>(value: T | T[] | null | undefined): T | null {
  if (value == null) return null;
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

export function getSupabaseErrorMessage(
  error: { message?: string } | null | undefined,
  fallback = "تعذّر تحميل البيانات. حاول مرة أخرى."
): string {
  if (!error?.message) return fallback;
  const msg = error.message.toLowerCase();
  if (msg.includes("fetch failed") || msg.includes("network")) {
    return "تعذّر الاتصال بالخادم. تحقق من الشبكة وحاول مرة أخرى.";
  }
  if (
    msg.includes("row-level security") ||
    msg.includes("violates row-level security")
  ) {
    return `خطأ صلاحيات (RLS): ${error.message}`;
  }
  return error.message;
}
