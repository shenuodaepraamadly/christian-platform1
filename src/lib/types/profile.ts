export type ProfileItem = {
  id: string;
  title: string;
  subtitle?: string;
  thumbnail?: string;
  type: "video" | "book" | "quote";
  href?: string;
  // Video-specific fields for premium VideoCard
  videoId?: string;
  duration?: number | null;
  viewCount?: number | null;
  createdAt?: string;
  videoUrl?: string;
  description?: string | null;
};

export type ProfileUserData = {
  full_name: string;
  bio: string;
  avatar_url: string;
  followers: number;
  following: number;
  stats: {
    videosWatched: number;
    booksRead: number;
    quotesCount: number;
  };
};

export type ProfileTab = "likes" | "saved" | "history" | "quotes";
