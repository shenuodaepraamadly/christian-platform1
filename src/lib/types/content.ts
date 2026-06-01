import type { BookCategoryId, SermonCategoryId } from "@/lib/constants";

export type FatherListItem = {
  id: string;
  name: string;
  bio: string;
  avatar_url: string;
};

export type BookListItem = {
  id: string;
  title: string;
  author: string;
  description: string;
  category: BookCategoryId | string;
  cover_image_url: string;
  fatherId?: string;
};

export type FatherVideoItem = {
  id: string;
  title: string;
  fatherName: string;
  category: SermonCategoryId | string;
  thumbnail: string;
  duration: number;
  views: number;
};

export type FatherQuoteItem = {
  id: string;
  text: string;
  source?: string;
};
