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
    const { videoId, text, timestamp } = body;

    if (!videoId || !text || timestamp === undefined || timestamp === null) {
      return NextResponse.json(
        { error: "جميع الحقول مطلوبة" },
        { status: 400 }
      );
    }

    // Ensure timestamp is a number (integer)
    const timestampNumber = typeof timestamp === 'number' ? Math.floor(timestamp) : parseInt(timestamp, 10);
    if (isNaN(timestampNumber)) {
      return NextResponse.json(
        { error: "التوقيت يجب أن يكون رقماً صحيحاً" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("quotes")
      .insert({
        user_id: user.id,
        video_id: videoId,
        text: text.trim(),
        timestamp: timestampNumber,
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase Error:", error);
      console.error("Error details:", JSON.stringify(error, null, 2));
      return NextResponse.json(
        { error: `فشل إنشاء الاقتباس: ${error.message}` },
        { status: 500 }
      );
    }

    // Revalidate cache to update UI
    revalidatePath("/watch/[id]", "page");
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Quote creation error:", error);
    return NextResponse.json(
      { error: "حدث خطأ غير متوقع" },
      { status: 500 }
    );
  }
}
