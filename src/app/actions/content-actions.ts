"use server";

import { revalidatePath } from "next/cache";
import { requireContentAdmin, requireSystemAdmin } from "@/lib/supabase/auth-role";
import { isCategoryType, type CategoryType } from "@/lib/types/category";
import { assertMutationRows } from "@/lib/supabase/mutation-result";
import { createClient } from "@/utils/supabase/server";

async function assertContentAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("يجب تسجيل الدخول.");
  }

  const check = await requireContentAdmin(supabase, user.id);
  if (!check.ok) {
    throw new Error(check.error);
  }

  return supabase;
}

async function assertSystemAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("يجب تسجيل الدخول.");
  }

  const check = await requireSystemAdmin(supabase, user.id);
  if (!check.ok) {
    throw new Error(check.error);
  }

  return supabase;
}

function parseCategoryType(type: string): CategoryType {
  if (!isCategoryType(type)) {
    throw new Error("نوع التصنيف غير صالح.");
  }
  return type;
}

export async function createCategoryAction(
  name: string,
  type: string
): Promise<{ success: true }> {
  const action = "createCategoryAction";
  const supabase = await assertContentAdmin();

  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error("اسم التصنيف مطلوب.");
  }

  const categoryType = parseCategoryType(type);

  const { data, error } = await supabase
    .from("categories")
    .insert({ name: trimmedName, type: categoryType })
    .select("id");

  assertMutationRows(action, data, error);

  revalidatePath("/admin/categories");
  return { success: true };
}

export async function updateCategoryAction(
  id: string,
  name: string,
  type: string
): Promise<{ success: true }> {
  const action = "updateCategoryAction";
  const supabase = await assertContentAdmin();

  const trimmedName = name.trim();
  if (!trimmedName) {
    throw new Error("اسم التصنيف مطلوب.");
  }

  const categoryType = parseCategoryType(type);

  const { data, error } = await supabase
    .from("categories")
    .update({ name: trimmedName, type: categoryType })
    .eq("id", id)
    .select("id");

  assertMutationRows(action, data, error, { id });

  revalidatePath("/admin/categories");
  return { success: true };
}

export async function deleteCategoryAction(
  id: string
): Promise<{ success: true }> {
  const action = "deleteCategoryAction";
  const supabase = await assertContentAdmin();

  const { data, error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .select("id");

  assertMutationRows(action, data, error, { id });

  revalidatePath("/admin/categories");
  return { success: true };
}

export async function upsertFatherAction(input: {
  id?: string;
  name: string;
  bio: string;
  avatarUrl: string;
}): Promise<{ success: true }> {
  const action = "upsertFatherAction";
  const supabase = await assertContentAdmin();

  const payload = {
    name: input.name.trim(),
    bio: input.bio.trim() || null,
    avatar_url: input.avatarUrl.trim() || null,
    image_url: input.avatarUrl.trim() || null,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("fathers")
      .update(payload)
      .eq("id", input.id)
      .select("id");

    assertMutationRows(action, data, error, { id: input.id });
  } else {
    const { data, error } = await supabase
      .from("fathers")
      .insert(payload)
      .select("id");

    assertMutationRows(action, data, error);
  }

  revalidatePath("/admin/fathers");
  revalidatePath("/fathers");
  return { success: true };
}

export async function deleteFatherAction(id: string): Promise<{ success: true }> {
  const action = "deleteFatherAction";
  const supabase = await assertContentAdmin();

  const { data, error } = await supabase
    .from("fathers")
    .delete()
    .eq("id", id)
    .select("id");

  assertMutationRows(action, data, error, { id });

  revalidatePath("/admin/fathers");
  revalidatePath("/fathers");
  return { success: true };
}

export async function upsertBookAction(input: {
  id?: string;
  title: string;
  author: string;
  description: string;
  category: string;
  coverImageUrl: string;
  pdfUrl: string;
  fatherId: string | null;
  isPublished: boolean;
  pages?: number;
}): Promise<{ success: true }> {
  const action = "upsertBookAction";
  const supabase = await assertContentAdmin();

  const payload = {
    title: input.title.trim(),
    author: input.author.trim() || null,
    description: input.description.trim() || null,
    category: input.category,
    cover_image_url: input.coverImageUrl.trim() || null,
    pdf_url: input.pdfUrl.trim() || null,
    father_id: input.fatherId || null,
    is_published: input.isPublished,
    pages: input.pages ?? null,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("books")
      .update(payload)
      .eq("id", input.id)
      .select("id");

    assertMutationRows(action, data, error, { id: input.id });
  } else {
    const { data, error } = await supabase
      .from("books")
      .insert(payload)
      .select("id");

    assertMutationRows(action, data, error);
  }

  revalidatePath("/admin/books");
  revalidatePath("/books");
  return { success: true };
}

export async function deleteBookAction(id: string): Promise<{ success: true }> {
  const action = "deleteBookAction";
  const supabase = await assertContentAdmin();

  const { data, error } = await supabase
    .from("books")
    .delete()
    .eq("id", id)
    .select("id");

  assertMutationRows(action, data, error, { id });

  revalidatePath("/admin/books");
  revalidatePath("/books");
  return { success: true };
}

export async function upsertVideoAction(input: {
  id?: string;
  title: string;
  videoUrl: string;
  thumbnailUrl: string;
  category: string;
  fatherId: string | null;
  isPublished: boolean;
  duration?: number;
}): Promise<{ success: true }> {
  const action = "upsertVideoAction";
  const supabase = await assertContentAdmin();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const payload = {
    title: input.title.trim(),
    video_url: input.videoUrl.trim() || null,
    thumbnail_url: input.thumbnailUrl.trim() || null,
    category: input.category,
    father_id: input.fatherId || null,
    is_published: input.isPublished,
    duration: input.duration ?? 0,
    created_by: user?.id,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("videos")
      .update(payload)
      .eq("id", input.id)
      .select("id");

    assertMutationRows(action, data, error, { id: input.id });
  } else {
    const { data, error } = await supabase
      .from("videos")
      .insert(payload)
      .select("id");

    assertMutationRows(action, data, error);
  }

  revalidatePath("/admin/videos");
  revalidatePath("/home");
  return { success: true };
}

export async function deleteVideoAction(id: string): Promise<{ success: true }> {
  const action = "deleteVideoAction";
  const supabase = await assertContentAdmin();

  const { data, error } = await supabase
    .from("videos")
    .delete()
    .eq("id", id)
    .select("id");

  assertMutationRows(action, data, error, { id });

  revalidatePath("/admin/videos");
  revalidatePath("/home");
  return { success: true };
}

export async function upsertPlatformVideoAction(input: {
  id?: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  videoUrl: string;
  duration?: number;
}): Promise<{ success: true }> {
  const action = "upsertPlatformVideoAction";
  const supabase = await assertContentAdmin();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const payload = {
    title: input.title.trim(),
    description: input.description.trim() || null,
    thumbnail_url: input.thumbnailUrl.trim(),
    video_url: input.videoUrl.trim(),
    hosting_provider: "cloudinary" as const,
    is_published: true,
    duration: input.duration ?? 0,
    category: null,
    father_id: null,
    created_by: user?.id,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("videos")
      .update(payload)
      .eq("id", input.id)
      .select("id");

    assertMutationRows(action, data, error, { id: input.id });
  } else {
    const { data, error } = await supabase
      .from("videos")
      .insert(payload)
      .select("id");

    assertMutationRows(action, data, error);
  }

  revalidatePath("/admin/platform-videos");
  revalidatePath("/(main)/our-videos");
  return { success: true };
}

export async function deletePlatformVideoAction(id: string): Promise<{ success: true }> {
  const action = "deletePlatformVideoAction";
  const supabase = await assertContentAdmin();

  const { data, error } = await supabase
    .from("videos")
    .delete()
    .eq("id", id)
    .select("id");

  assertMutationRows(action, data, error, { id });

  revalidatePath("/admin/platform-videos");
  revalidatePath("/(main)/our-videos");
  return { success: true };
}

export async function dismissReport(reportId: string): Promise<{ success: true }> {
  const action = "dismissReport";
  const supabase = await assertSystemAdmin();

  const { data, error } = await supabase
    .from("reported_comments")
    .delete()
    .eq("id", reportId)
    .select("id");

  assertMutationRows(action, data, error, { reportId });

  revalidatePath("/system-admin/reported-comments");
  return { success: true };
}

export async function deleteReportedComment(commentId: string): Promise<{ success: true }> {
  const action = "deleteReportedComment";
  const supabase = await assertSystemAdmin();

  const { data, error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId)
    .select("id");

  assertMutationRows(action, data, error, { commentId });

  revalidatePath("/system-admin/reported-comments");
  return { success: true };
}
