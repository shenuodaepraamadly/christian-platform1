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

    // Check if already saved
    const { data: existingSave } = await supabase
      .from("saved")
      .select("id")
      .eq("user_id", user.id)
      .eq("video_id", videoId)
      .single();

    if (existingSave) {
      // Unsave
      const { error } = await supabase
        .from("saved")
        .delete()
        .eq("user_id", user.id)
        .eq("video_id", videoId);

      if (error) {
        console.error("Error unsaving video:", error);
        return NextResponse.json(
          { error: "فشل إلغاء الحفظ" },
          { status: 500 }
        );
      }
    } else {
      // Save
      const { error } = await supabase
        .from("saved")
        .insert({
          user_id: user.id,
          video_id: videoId,
        });

      if (error) {
        console.error("Error saving video:", error);
        return NextResponse.json(
          { error: "فشل حفظ الفيديو" },
          { status: 500 }
        );
      }
    }

    // Revalidate cache to update UI
    revalidatePath("/watch/[id]", "page");
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Save action error:", error);
    return NextResponse.json(
      { error: "حدث خطأ غير متوقع" },
      { status: 500 }
    );
  }
}
