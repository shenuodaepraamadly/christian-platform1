import type { SupabaseClient } from "@supabase/supabase-js";
import { PLACEHOLDER_COVER } from "@/lib/constants";
import type { BookListItem } from "@/lib/types/content";
import { getSupabaseErrorMessage } from "@/lib/supabase/resolve-relation";

type BookRow = {
  id: string;
  title: string;
  author: string | null;
  description: string | null;
  cover_image_url: string | null;
  category: string | null;
  father_id: string | null;
  pages: number | null;
  pdf_url: string | null;
  is_published: boolean | null;
};

export type BookDetail = {
  id: string;
  title: string;
  author: string;
  description: string;
  cover_image_url: string;
  pages?: number;
  pdfUrl?: string;
  readProgress: number;
};

function mapBookListItem(row: BookRow): BookListItem {
  return {
    id: row.id,
    title: row.title,
    author: row.author ?? "مؤلف غير معروف",
    description: row.description?.trim() || "",
    category: row.category ?? "spiritual",
    cover_image_url: row.cover_image_url ?? PLACEHOLDER_COVER,
    fatherId: row.father_id ?? undefined,
  };
}

export async function fetchBooksList(
  supabase: SupabaseClient
): Promise<{ data: BookListItem[]; error: string | null }> {
  const { data, error } = await supabase
    .from("books")
    .select(
      "id, title, author, description, cover_image_url, category, father_id"
    )
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) {
    return { data: [], error: getSupabaseErrorMessage(error) };
  }

  return {
    data: ((data ?? []) as BookRow[]).map(mapBookListItem),
    error: null,
  };
}

export async function fetchBookDetail(
  supabase: SupabaseClient,
  bookId: string,
  userId?: string
): Promise<{ data: BookDetail | null; error: string | null }> {
  const { data, error } = await supabase
    .from("books")
    .select(
      "id, title, author, description, cover_image_url, category, pages, pdf_url, is_published"
    )
    .eq("id", bookId)
    .maybeSingle();

  if (error) {
    return { data: null, error: getSupabaseErrorMessage(error) };
  }

  if (!data) {
    return { data: null, error: null };
  }

  const row = data as BookRow;
  let readProgress = 0;

  if (userId) {
    const { data: historyRow } = await supabase
      .from("history")
      .select("progress, progress_percent")
      .eq("user_id", userId)
      .eq("book_id", bookId)
      .maybeSingle();

    if (historyRow) {
      const h = historyRow as {
        progress: number | null;
        progress_percent: number | null;
      };
      readProgress = Math.round(
        h.progress_percent ?? h.progress ?? 0
      );
    }
  }

  return {
    data: {
      id: row.id,
      title: row.title,
      author: row.author ?? "مؤلف غير معروف",
      description: row.description?.trim() || "لا يوجد وصف متاح لهذا الكتاب.",
      cover_image_url: row.cover_image_url ?? PLACEHOLDER_COVER,
      pages: row.pages ?? undefined,
      pdfUrl: row.pdf_url ?? undefined,
      readProgress,
    },
    error: null,
  };
}
