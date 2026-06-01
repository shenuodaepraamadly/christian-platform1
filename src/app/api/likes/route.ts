import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
    }

    const body = await request.json();
    const { videoId } = body;

    if (!videoId) {
      return NextResponse.json(
        { error: "معرف الفيديو مطلوب" },
        { status: 400 }
      );
    }

    // Check if already liked
    const { data: existingLike } = await supabase
      .from("likes")
      .select("id")
      .eq("user_id", user.id)
      .eq("video_id", videoId)
      .single();

    if (existingLike) {
      // Unlike
      const { error } = await supabase
        .from("likes")
        .delete()
        .eq("user_id", user.id)
        .eq("video_id", videoId);

      if (error) {
        console.error("Error unliking video:", error);
        return NextResponse.json(
          { error: "فشل إلغاء الإعجاب" },
          { status: 500 }
        );
      }
    } else {
      // Like
      const { error } = await supabase
        .from("likes")
        .insert({
          user_id: user.id,
          video_id: videoId,
        });

      if (error) {
        console.error("Error liking video:", error);
        return NextResponse.json(
          { error: "فشل الإعجاب بالفيديو" },
          { status: 500 }
        );
      }
    }

    // Revalidate cache to update UI
    revalidatePath("/watch/[id]", "page");
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Like action error:", error);
    return NextResponse.json(
      { error: "حدث خطأ غير متوقع" },
      { status: 500 }
    );
  }
}
