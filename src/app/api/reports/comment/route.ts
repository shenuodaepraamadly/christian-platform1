import { createClient } from "@/utils/supabase/server";
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول للإبلاغ" }, { status: 401 });
    }

    // Check if user is banned
    const { data: userData } = await supabase
      .from("users")
      .select("is_banned")
      .eq("id", user.id)
      .single();

    if (userData?.is_banned) {
      return NextResponse.json({ error: "تم حظر حسابك" }, { status: 403 });
    }

    const body = await request.json();
    const { commentId, reportedId, reason, customReason } = body;

    if (!commentId || !reportedId || !reason) {
      return NextResponse.json(
        { error: "بيانات ناقصة" },
        { status: 400 }
      );
    }

    // Use service role to check for duplicate reports (bypasses RLS)
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: existingReport } = await supabaseAdmin
      .from("reported_comments")
      .select("id")
      .eq("reporter_id", user.id)
      .eq("comment_id", commentId)
      .single();

    if (existingReport) {
      return NextResponse.json(
        { error: "لقد قمت بالإبلاغ عن هذا التعليق مسبقاً" },
        { status: 409 }
      );
    }

    // Create the report using standard client (respects RLS)
    const { error: reportError } = await supabase.from("reported_comments").insert({
      reporter_id: user.id,
      reported_id: reportedId,
      comment_id: commentId,
      reason,
      custom_reason: customReason || null,
      status: "pending",
    });

    if (reportError) {
      console.error("Error creating report:", reportError);
      return NextResponse.json(
        { error: "فشل في إنشاء الإبلاغ" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Error in report API:", error);
    return NextResponse.json(
      { error: "حدث خطأ في الخادم" },
      { status: 500 }
    );
  }
}
