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

    if (!reportId) {
      return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
    }

    // Use service role to dismiss report
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { error } = await supabaseAdmin
      .from("reported_comments")
      .update({
        status: "dismissed",
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      })
      .eq("id", reportId);

    if (error) {
      console.error("Error dismissing report:", error);
      return NextResponse.json({ error: "فشل في تجاهل الإبلاغ" }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error in dismiss API:", error);
    return NextResponse.json({ error: "حدث خطأ في الخادم" }, { status: 500 });
  }
}
