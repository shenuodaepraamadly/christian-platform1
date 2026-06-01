"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

export async function toggleLike(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Unauthorized" };
  }

  const videoId = formData.get("videoId") as string;

  if (!videoId) {
    return { success: false, error: "Missing videoId" };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("likes")
    .select("id")
    .eq("user_id", user.id)
    .eq("video_id", videoId)
    .single();

  if (fetchError && fetchError.code !== "PGRST116") {
    return { success: false, error: fetchError.message };
  }

  let error;
  if (existing) {
    const { error: deleteError } = await supabase.from("likes").delete().eq("id", existing.id);
    error = deleteError;
  } else {
    const { error: insertError } = await supabase.from("likes").insert({ user_id: user.id, video_id: videoId });
    error = insertError;
  }

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/watch/[id]", "page");
  return { success: true };
}

export async function toggleSave(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Unauthorized" };
  }

  const videoId = formData.get("videoId") as string;

  if (!videoId) {
    return { success: false, error: "Missing videoId" };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("saved")
    .select("id")
    .eq("user_id", user.id)
    .eq("video_id", videoId)
    .single();

  if (fetchError && fetchError.code !== "PGRST116") {
    return { success: false, error: fetchError.message };
  }

  let error;
  if (existing) {
    const { error: deleteError } = await supabase.from("saved").delete().eq("id", existing.id);
    error = deleteError;
  } else {
    const { error: insertError } = await supabase.from("saved").insert({ user_id: user.id, video_id: videoId });
    error = insertError;
  }

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/watch/[id]", "page");
  return { success: true };
}

export async function deleteComment(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  const commentId = formData.get("commentId") as string;

  if (!commentId) {
    throw new Error("Missing commentId");
  }

  const { error } = await supabase.from("comments").delete().eq("id", commentId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/watch/[id]", "page");
}

export async function editComment(formData: FormData): Promise<void> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error("Unauthorized");
    }

    const commentId = formData.get("commentId") as string;
    const content = formData.get("content") as string;

    if (!commentId || !content?.trim()) {
      throw new Error("Missing required fields");
    }

    // Server-side validation: 100 character limit
    if (content.length > 100) {
      throw new Error("الحد الأقصى للتعليق هو 100 حرف");
    }

    // Profanity filter
    if (containsProfanity(content)) {
      throw new Error("يحتوي التعليق على كلمات غير لائقة");
    }

    // Verify user owns the comment
    const { data: comment, error: fetchError } = await supabase
      .from("comments")
      .select("user_id")
      .eq("id", commentId)
      .single();

    if (fetchError || !comment) {
      throw new Error("Comment not found");
    }

    if (comment.user_id !== user.id) {
      throw new Error("Unauthorized");
    }

    const { error } = await supabase
      .from("comments")
      .update({ content: content.trim() })
      .eq("id", commentId);

    if (error) {
      console.error("Failed to edit comment:", error);
      throw new Error(error.message);
    }

    revalidatePath("/watch/[id]", "page");
  } catch (error) {
    console.error("Failed to edit comment:", error);
    throw error;
  }
}

export async function reportComment(formData: FormData): Promise<void> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error("Unauthorized");
    }

    const commentId = formData.get("commentId") as string;
    const reason = formData.get("reason") as string;

    if (!commentId) {
      throw new Error("Missing commentId");
    }

    // Insert into reported_comments table
    const { error } = await supabase
      .from("reported_comments")
      .insert({
        comment_id: commentId,
        reporter_id: user.id,
        reason: reason || "No reason provided",
      });

    if (error) {
      console.error("Failed to report comment:", error);
      throw new Error(error.message);
    }
  } catch (error) {
    console.error("Failed to report comment:", error);
    throw error;
  }
}

// Profanity filter list
const PROFANITY_WORDS = [
  "sex", "porn", "fuck", "shit", "damn", "ass", "bitch", "whore", "slut",
  "bastard", "dick", "cock", "pussy", "cunt", "nigger", "nigga",
  "إباحية", "جنس", "زنا", "خنثى", "قحب", "عاهرة", "مومس", "شرموطة",
  "كس", "زب", "طيز", "خول", "لواط", "سكس", "نيك", "ممحون"
];

function containsProfanity(text: string): boolean {
  const lowerText = text.toLowerCase();
  return PROFANITY_WORDS.some(word => lowerText.includes(word));
}

export async function addComment(formData: FormData): Promise<void> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error("Unauthorized");
    }

    const content = formData.get("content") as string;
    const videoId = formData.get("videoId") as string;
    const parentCommentId = formData.get("parentCommentId") as string | null;

    if (!content?.trim() || !videoId) {
      throw new Error("Missing required fields");
    }

    // Server-side validation: 100 character limit
    if (content.length > 100) {
      throw new Error("الحد الأقصى للتعليق هو 100 حرف");
    }

    // Profanity filter
    if (containsProfanity(content)) {
      throw new Error("يحتوي التعليق على كلمات غير لائقة");
    }

    const { error } = await supabase
      .from("comments")
      .insert({
        user_id: user.id,
        video_id: videoId,
        content: content.trim(),
        parent_comment_id: parentCommentId || null,
      });

    if (error) {
      console.error("Failed to add comment:", error);
      throw new Error(error.message);
    }

    revalidatePath("/watch/[id]", "page");
  } catch (error) {
    console.error("Failed to add comment:", error);
    throw error;
  }
}

export async function recordWatchHistory(videoId: string) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    if (!videoId) {
      return { success: false, error: "Missing videoId" };
    }

    // Step 1: Query the history table to check if the user has watched this video
    const { data: existingHistory, error: fetchError } = await supabase
      .from("history")
      .select("id")
      .eq("user_id", user.id)
      .eq("video_id", videoId)
      .maybeSingle();

    console.log("recordWatchHistory - user_id:", user.id, "videoId:", videoId, "existingHistory:", existingHistory, "fetchError:", fetchError);

    if (fetchError) {
      console.error("Failed to fetch history entry:", fetchError);
      return { success: false, error: fetchError.message };
    }

    // Step 2: If the record exists, ONLY update the updated_at timestamp
    // Then use EARLY RETURN to exit the function completely
    if (existingHistory) {
      console.log("Existing history found - updating timestamp only, NOT incrementing view count");
      const { error: updateError } = await supabase
        .from("history")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", existingHistory.id);

      if (updateError) {
        console.error("Failed to update history timestamp:", updateError);
        return { success: false, error: updateError.message };
      }

      // EARLY RETURN - execution stops here, view count increment is unreachable
      return { success: true };
    }

    // Step 3: If the record does NOT exist (only reached when existingHistory is null)
    // Insert new history record, then increment view count
    console.log("No existing history - inserting new record and incrementing view count");

    const { error: insertError } = await supabase
      .from("history")
      .insert({
        user_id: user.id,
        video_id: videoId,
        updated_at: new Date().toISOString(),
      });

    if (insertError) {
      console.error("Failed to insert history record:", insertError);
      return { success: false, error: insertError.message };
    }

    // Fetch current view count
    const { data: video, error: videoFetchError } = await supabase
      .from("videos")
      .select("views_count")
      .eq("id", videoId)
      .single();

    if (videoFetchError) {
      console.error("Failed to fetch video for view count:", videoFetchError);
      return { success: false, error: videoFetchError.message };
    }

    // Increment view count
    const newCount = (video?.views_count ?? 0) + 1;
    const { error: updateCountError } = await supabase
      .from("videos")
      .update({ views_count: newCount })
      .eq("id", videoId);

    if (updateCountError) {
      console.error("Failed to increment view count:", updateCountError);
      return { success: false, error: updateCountError.message };
    }

    return { success: true };
  } catch (error) {
    console.error("Failed to record history:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}
