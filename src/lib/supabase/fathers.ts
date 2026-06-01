import type { SupabaseClient } from "@supabase/supabase-js";
import {
  PLACEHOLDER_AVATAR,
  PLACEHOLDER_COVER,
  PLACEHOLDER_THUMBNAIL,
} from "@/lib/constants";
import type {
  BookListItem,
  FatherListItem,
  FatherQuoteItem,
  FatherVideoItem,
} from "@/lib/types/content";
import { resolveRelation, getSupabaseErrorMessage } from "@/lib/supabase/resolve-relation";

type FatherRow = {
  id: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  image_url?: string | null;
};

type VideoRow = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: number | null;
  views_count: number | null;
  category: string | null;
  fathers: { name: string; image_url: string | null } | { name: string; image_url: string | null }[] | null;
};

type BookRow = {
  id: string;
  title: string;
  author: string | null;
  description: string | null;
  cover_image_url: string | null;
  category: string | null;
  father_id: string | null;
};

type QuoteRow = {
  id: string;
  text: string;
  timestamp: number | null;
  video_id: string;
  videos: { title: string; father_id: string } | { title: string; father_id: string }[] | null;
};

function mapFather(row: FatherRow): FatherListItem {
  return {
    id: row.id,
    name: row.name,
    bio: row.bio?.trim() || "لا توجد نبذة متاحة.",
    avatar_url: row.avatar_url ?? row.image_url ?? PLACEHOLDER_AVATAR,
  };
}

function mapVideo(row: VideoRow, fallbackFatherName: string): FatherVideoItem {
  const father = resolveRelation(row.fathers);
  return {
    id: row.id,
    title: row.title,
    fatherName: father?.name ?? fallbackFatherName,
    category: row.category ?? "faith",
    thumbnail: row.thumbnail_url ?? PLACEHOLDER_THUMBNAIL,
    duration: row.duration ?? 0,
    views: row.views_count ?? 0,
  };
}

function mapBook(row: BookRow): BookListItem {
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

function mapQuote(row: QuoteRow): FatherQuoteItem {
  const video = resolveRelation(row.videos);
  return {
    id: row.id,
    text: row.text,
    source: video?.title,
  };
}

export async function fetchFathersList(
  supabase: SupabaseClient
): Promise<{ data: FatherListItem[]; error: string | null }> {
  const { data, error } = await supabase
    .from("fathers")
    .select("id, name, bio, avatar_url, image_url")
    .order("name", { ascending: true });

  if (error) {
    return { data: [], error: getSupabaseErrorMessage(error) };
  }

  return {
    data: ((data ?? []) as FatherRow[]).map(mapFather),
    error: null,
  };
}

export type FatherDetailData = {
  father: FatherListItem;
  videos: FatherVideoItem[];
  books: BookListItem[];
  quotes: FatherQuoteItem[];
};

export async function fetchFatherDetail(
  supabase: SupabaseClient,
  fatherId: string
): Promise<{ data: FatherDetailData | null; error: string | null }> {
  const [fatherResult, videosResult, booksResult, quotesResult] =
    await Promise.all([
      supabase
        .from("fathers")
        .select("id, name, bio, avatar_url, image_url")
        .eq("id", fatherId)
        .maybeSingle(),
      supabase
        .from("videos")
        .select(
          "id, title, thumbnail_url, duration, views_count, category, fathers(name, image_url)"
        )
        .eq("father_id", fatherId)
        .eq("is_published", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("books")
        .select(
          "id, title, author, description, cover_image_url, category, father_id"
        )
        .eq("father_id", fatherId)
        .eq("is_published", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("quotes")
        .select("id, text, timestamp, video_id, videos!inner(title, father_id)")
        .eq("videos.father_id", fatherId)
        .order("created_at", { ascending: false }),
    ]);

  const firstError =
    fatherResult.error ??
    videosResult.error ??
    booksResult.error ??
    quotesResult.error;

  if (firstError) {
    return { data: null, error: getSupabaseErrorMessage(firstError) };
  }

  if (!fatherResult.data) {
    return { data: null, error: null };
  }

  const father = mapFather(fatherResult.data as FatherRow);

  return {
    data: {
      father,
      videos: ((videosResult.data ?? []) as VideoRow[]).map((v) =>
        mapVideo(v, father.name)
      ),
      books: ((booksResult.data ?? []) as BookRow[]).map(mapBook),
      quotes: ((quotesResult.data ?? []) as QuoteRow[]).map(mapQuote),
    },
    error: null,
  };
}
