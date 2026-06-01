import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { videoId } = body;

    if (!videoId) {
      return NextResponse.json(
        { error: "معرف الفيديو مطلوب" },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let shouldIncrement = false;

    if (user) {
      // Check if user has already viewed this video
      const { data: existingView, error: viewCheckError } = await supabase
        .from("video_views")
        .select("id, viewed_at")
        .eq("user_id", user.id)
        .eq("video_id", videoId)
        .maybeSingle();

      if (viewCheckError) {
        console.error("Error checking existing view:", viewCheckError);
      }

      // Only increment if this is a new view or hasn't been viewed today
      if (!existingView) {
        // First time viewing - insert record and increment
        await supabase.from("video_views").insert({
          user_id: user.id,
          video_id: videoId,
        });
        shouldIncrement = true;
      } else {
        // Check if viewed today (optional: you could limit to once per day)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const viewedDate = new Date(existingView.viewed_at);
        viewedDate.setHours(0, 0, 0, 0);

        if (viewedDate.getTime() !== today.getTime()) {
          // Viewed on a different day - update timestamp and increment
          await supabase
            .from("video_views")
            .update({ viewed_at: new Date().toISOString() })
            .eq("id", existingView.id);
          shouldIncrement = true;
        }
        // Else: already viewed today - don't increment
      }
    } else {
      // Anonymous user - still increment but without tracking
      // You could implement IP-based tracking here if desired
      shouldIncrement = true;
    }

    // Only increment view_count if it's a new unique view
    if (shouldIncrement) {
      const { error } = await supabase.rpc("increment_view_count", {
        video_id: videoId,
      });

      // Fallback if RPC doesn't exist
      if (error) {
        const { data: currentVideo } = await supabase
          .from("videos")
          .select("views_count")
          .eq("id", videoId)
          .single();

        if (currentVideo) {
          const { error: updateError } = await supabase
            .from("videos")
            .update({ views_count: (currentVideo.views_count || 0) + 1 })
            .eq("id", videoId);

          if (updateError) {
            console.error("Error incrementing view count (fallback):", updateError);
            return NextResponse.json(
              { error: "فشل تحديث عدد المشاهدات" },
              { status: 500 }
            );
          }
        }
      }
    }

    // Revalidate cache to update UI
    revalidatePath("/watch/[id]", "page");
    revalidatePath("/", "layout");
    revalidatePath("/home", "page");

    return NextResponse.json({ success: true, incremented: shouldIncrement });
  } catch (error) {
    console.error("View count error:", error);
    return NextResponse.json(
      { error: "حدث خطأ غير متوقع" },
      { status: 500 }
    );
  }
}
