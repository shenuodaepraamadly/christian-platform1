export const PLACEHOLDER_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'%3E%3Crect fill='%23e2e8f0' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='16'%3Eصورة%3C/text%3E%3C/svg%3E";

export const PLACEHOLDER_COVER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='480' viewBox='0 0 320 480'%3E%3Crect fill='%23e2e8f0' width='320' height='480'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='18'%3Eكتاب%3C/text%3E%3C/svg%3E";

export const PLACEHOLDER_THUMBNAIL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360' viewBox='0 0 640 360'%3E%3Crect fill='%23e2e8f0' width='640' height='360'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='20'%3Eفيديو%3C/text%3E%3C/svg%3E";

export const LOADING_MESSAGE = "جاري تحميل البيانات...";
export const COMING_SOON_MESSAGE = "جاري النزول قريباً";

export type BookCategoryId =
  | "spiritual"
  | "creed"
  | "church-history"
  | "youth"
  | "family";

export type SermonCategoryId =
  | "faith"
  | "church"
  | "youth"
  | "prayer"
  | "church-history"
  | "family";

export const BOOK_CATEGORIES: { id: BookCategoryId; label: string }[] = [
  { id: "spiritual", label: "كتب روحية" },
  { id: "creed", label: "كتب عقائد" },
  { id: "church-history", label: "كتب تاريخ الكنيسة" },
  { id: "youth", label: "كتب الشباب" },
  { id: "family", label: "كتب الأسرة" },
];

export const SERMON_CATEGORIES: { id: SermonCategoryId; label: string }[] = [
  { id: "faith", label: "الإيمان" },
  { id: "church", label: "الكنيسة" },
  { id: "youth", label: "الشباب" },
  { id: "prayer", label: "الصلاة" },
  { id: "church-history", label: "تاريخ الكنيسة" },
  { id: "family", label: "الأسرة" },
];
