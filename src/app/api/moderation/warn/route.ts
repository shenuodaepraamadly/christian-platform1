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
      return NextResponse.json({ error: "يجب تسجيل الدخول" }, { status: 401 });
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

    // SECURITY: Only system_admin can perform moderation actions
    const { data: currentUser } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!currentUser || currentUser.role !== "system_admin") {
      return NextResponse.json({ error: "غير مصرح - يتطلب صلاحية مدير النظام" }, { status: 403 });
    }

    const formData = await request.formData();
    const reportId = formData.get("reportId") as string;
    const reportedUserId = formData.get("reportedUserId") as string;

    if (!reportId || !reportedUserId) {
      return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
    }

    // Use service role to increment warnings
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Increment user warnings
    const { error: warningError } = await supabaseAdmin.rpc("increment_user_warnings", {
      user_id: reportedUserId,
      increment_by: 1,
    });

    if (warningError) {
      console.error("Error incrementing warnings:", warningError);
      return NextResponse.json({ error: "فشل في إرسال التحذير" }, { status: 500 });
    }

    // Insert notification for the warned user
    const { error: notificationError } = await supabaseAdmin
      .from("notifications")
      .insert({
        user_id: reportedUserId,
        title: "تحذير إداري ⚠️",
        message: "لقد تلقيت تحذيراً من الإدارة بسبب انتهاك شروط المنصة. تكرار المخالفة قد يؤدي إلى حظر حسابك.",
        type: "warning",
      });

    if (notificationError) {
      console.error("Error inserting notification:", notificationError);
    }

    // Update report status
    const { error: reportError } = await supabaseAdmin
      .from("reported_comments")
      .update({
        status: "action_taken",
        action_taken: "warning",
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      })
      .eq("id", reportId);

    if (reportError) {
      console.error("Error updating report:", reportError);
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error in warn API:", error);
    return NextResponse.json({ error: "حدث خطأ في الخادم" }, { status: 500 });
  }
}
