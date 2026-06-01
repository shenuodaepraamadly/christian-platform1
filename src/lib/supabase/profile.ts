import type { SupabaseClient } from "@supabase/supabase-js";
import { PLACEHOLDER_AVATAR, PLACEHOLDER_COVER, PLACEHOLDER_THUMBNAIL } from "@/lib/constants";
import type { ProfileItem, ProfileTab, ProfileUserData } from "@/lib/types/profile";
import { resolveRelation, getSupabaseErrorMessage } from "@/lib/supabase/resolve-relation";

type UserRow = {
  id: string;
  full_name: string | null;
  bio: string | null;
  avatar_url?: string | null;
};

type LikeRow = {
  id: string;
  video_id: string | null;
  book_id: string | null;
  videos: { id: string; title: string; thumbnail_url: string | null; duration: number | null; views_count: number | null; created_at: string; fathers: { name: string; image_url: string | null } | null } | { id: string; title: string; thumbnail_url: string | null; duration: number | null; views_count: number | null; created_at: string; fathers: { name: string; image_url: string | null } | null }[] | null;
  books: { title: string; cover_image_url: string | null } | { title: string; cover_image_url: string | null }[] | null;
};

type SavedRow = LikeRow;

type HistoryRow = {
  id: string;
  video_id: string | null;
  book_id: string | null;
  updated_at: string;
  progress: number | null;
  progress_percent: number | null;
  videos: { id: string; title: string; thumbnail_url: string | null; duration: number | null; views_count: number | null; created_at: string; fathers: { name: string; image_url: string | null } | null } | { id: string; title: string; thumbnail_url: string | null; duration: number | null; views_count: number | null; created_at: string; fathers: { name: string; image_url: string | null } | null }[] | null;
  books: { title: string; cover_image_url: string | null } | { title: string; cover_image_url: string | null }[] | null;
};

type QuoteRow = {
  id: string;
  text: string;
  timestamp: number | null;
  video_id: string | null;
  videos: { id: string; title: string; thumbnail_url: string | null; duration: number | null; views_count: number | null; created_at: string; fathers: { name: string; image_url: string | null } | null } | { id: string; title: string; thumbnail_url: string | null; duration: number | null; views_count: number | null; created_at: string; fathers: { name: string; image_url: string | null } | null }[] | null;
};

function formatTimestamp(seconds: number | null | undefined): string | undefined {
  if (seconds == null || Number.isNaN(seconds)) return undefined;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function mapLikeOrSavedRow(
  row: LikeRow | SavedRow,
  kind: "likes" | "saved"
): ProfileItem | null {
  const video = resolveRelation(row.videos);
  const book = resolveRelation(row.books);

  if (row.video_id && video) {
    const fatherName = video.fathers?.name ?? "منصة المسيحية";
    return {
      id: row.id,
      videoId: video.id,
      title: video.title,
      subtitle: fatherName,
      thumbnail: video.thumbnail_url ?? PLACEHOLDER_THUMBNAIL,
      type: "video",
      href: `/watch/${row.video_id}`,
      duration: video.duration,
      viewCount: video.views_count ?? 0,
      createdAt: video.created_at,
    };
  }

  if (row.book_id && book) {
    return {
      id: row.id,
      title: book.title,
      thumbnail: book.cover_image_url ?? PLACEHOLDER_COVER,
      type: "book",
      href: `/books/${row.book_id}`,
    };
  }

  if (row.video_id) {
    return {
      id: row.id,
      title: kind === "likes" ? "فيديو" : "فيديو محفوظ",
      type: "video",
      href: `/watch/${row.video_id}`,
    };
  }

  if (row.book_id) {
    return {
      id: row.id,
      title: kind === "likes" ? "كتاب" : "كتاب محفوظ",
      type: "book",
      href: `/books/${row.book_id}`,
    };
  }

  return null;
}

function mapHistoryRow(row: HistoryRow): ProfileItem | null {
  const video = resolveRelation(row.videos);
  const book = resolveRelation(row.books);
  const progress = row.progress_percent ?? row.progress;

  if (row.video_id && video) {
    const fatherName = video.fathers?.name ?? "منصة المسيحية";
    return {
      id: row.id,
      videoId: video.id,
      title: video.title,
      subtitle: fatherName,
      thumbnail: video.thumbnail_url ?? PLACEHOLDER_THUMBNAIL,
      type: "video",
      href: `/watch/${row.video_id}`,
      duration: video.duration,
      viewCount: video.views_count ?? 0,
      createdAt: video.created_at,
    };
  }

  if (row.book_id && book) {
    return {
      id: row.id,
      title: book.title,
      thumbnail: book.cover_image_url ?? PLACEHOLDER_COVER,
      type: "book",
      href: `/books/${row.book_id}`,
    };
  }

  return null;
}

function mapQuoteRow(row: QuoteRow): ProfileItem {
  const video = resolveRelation(row.videos);
  const timeLabel = formatTimestamp(row.timestamp);
  const videoTitle = video?.title;

  return {
    id: row.id,
    title: row.text,
    subtitle:
      videoTitle && timeLabel
        ? `${videoTitle} · ${timeLabel}`
        : videoTitle ?? timeLabel,
    thumbnail: video?.thumbnail_url ?? undefined,
    type: "quote",
    href: row.video_id ? `/watch/${row.video_id}` : undefined,
  };
}

export type ProfileLoadResult = {
  user: ProfileUserData | null;
  tabItems: Record<ProfileTab, ProfileItem[]>;
  error: string | null;
};

export async function loadProfileData(
  supabase: SupabaseClient
): Promise<ProfileLoadResult> {
  const emptyTabs: Record<ProfileTab, ProfileItem[]> = {
    likes: [],
    saved: [],
    history: [],
    quotes: [],
  };

  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    return {
      user: null,
      tabItems: emptyTabs,
      error: getSupabaseErrorMessage(authError, "يجب تسجيل الدخول لعرض الملف الشخصي."),
    };
  }

  const userId = authUser.id;

  const [
    profileResult,
    historyCountResult,
    savedBooksCountResult,
    quotesCountResult,
    followersCountResult,
    followingCountResult,
    likesResult,
    savedResult,
    historyResult,
    quotesResult,
  ] = await Promise.all([
    supabase
      .from("users")
      .select("id, full_name, bio, avatar_url")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("history")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .not("video_id", "is", null),
    supabase
      .from("saved")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .not("book_id", "is", null),
    supabase
      .from("quotes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    supabase
      .from("followers")
      .select("id", { count: "exact", head: true })
      .eq("following_id", userId),
    supabase
      .from("followers")
      .select("id", { count: "exact", head: true })
      .eq("follower_id", userId),
    supabase
      .from("likes")
      .select(
        "id, video_id, book_id, videos(id, title, thumbnail_url, duration, views_count, created_at, fathers(name, image_url)), books(title, cover_image_url)"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("saved")
      .select(
        "id, video_id, book_id, videos(id, title, thumbnail_url, duration, views_count, created_at, fathers(name, image_url)), books(title, cover_image_url)"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("history")
      .select(
        "id, video_id, book_id, updated_at, progress, progress_percent, videos(id, title, thumbnail_url, duration, views_count, created_at, fathers(name, image_url)), books(title, cover_image_url)"
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("quotes")
      .select("id, text, timestamp, video_id, videos(id, title, thumbnail_url, duration, views_count, created_at, fathers(name, image_url))")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const firstError =
    profileResult.error ??
    historyCountResult.error ??
    savedBooksCountResult.error ??
    quotesCountResult.error ??
    likesResult.error ??
    savedResult.error ??
    historyResult.error ??
    quotesResult.error;

  if (firstError) {
    return {
      user: null,
      tabItems: emptyTabs,
      error: getSupabaseErrorMessage(firstError),
    };
  }

  const profile = profileResult.data as UserRow | null;
  const meta = authUser.user_metadata as Record<string, unknown> | undefined;
  const metaName = [meta?.first_name, meta?.father_name]
    .filter(Boolean)
    .join(" ")
    .trim();

  const displayUser: ProfileUserData = {
    full_name:
      (profile?.full_name?.trim()) ||
      metaName ||
      authUser.email?.split("@")[0] ||
      "مستخدم المنصة",
    bio: profile?.bio?.trim() || "لم تُضف نبذة بعد.",
    avatar_url:
      profile?.avatar_url ??
      PLACEHOLDER_AVATAR,
    followers: followersCountResult.error
      ? 0
      : (followersCountResult.count ?? 0),
    following: followingCountResult.error
      ? 0
      : (followingCountResult.count ?? 0),
    stats: {
      videosWatched: historyCountResult.count ?? 0,
      booksRead: savedBooksCountResult.count ?? 0,
      quotesCount: quotesCountResult.count ?? 0,
    },
  };

  const likes = ((likesResult.data ?? []) as unknown as LikeRow[])
    .map((row) => mapLikeOrSavedRow(row, "likes"))
    .filter((item): item is ProfileItem => item != null);

  const saved = ((savedResult.data ?? []) as unknown as SavedRow[])
    .map((row) => mapLikeOrSavedRow(row, "saved"))
    .filter((item): item is ProfileItem => item != null);

  const history = ((historyResult.data ?? []) as unknown as HistoryRow[])
    .map(mapHistoryRow)
    .filter((item): item is ProfileItem => item != null);

  const quotes = ((quotesResult.data ?? []) as unknown as QuoteRow[]).map(mapQuoteRow);

  return {
    user: displayUser,
    tabItems: { likes, saved, history, quotes },
    error: null,
  };
}
