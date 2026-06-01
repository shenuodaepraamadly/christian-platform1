export const CATEGORY_TYPES = ["video", "book"] as const;

export type CategoryType = (typeof CATEGORY_TYPES)[number];

export function isCategoryType(value: string): value is CategoryType {
  return CATEGORY_TYPES.includes(value as CategoryType);
}

export type CategoryRow = {
  id: string;
  name: string;
  type: CategoryType;
};

export const CATEGORY_TYPE_LABELS: Record<CategoryType, string> = {
  video: "فيديو",
  book: "كتاب",
};
