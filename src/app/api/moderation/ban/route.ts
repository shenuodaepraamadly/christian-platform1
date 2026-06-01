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
    const reportedUserId = formData.get("reportedUserId") as string;

    if (!reportedUserId) {
      return NextResponse.json({ error: "بيانات ناقصة" }, { status: 400 });
    }

    // Use service role to check current ban status
    const supabaseAdmin = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: reportedUser } = await supabaseAdmin
      .from("users")
      .select("is_banned")
      .eq("id", reportedUserId)
      .single();

    if (!reportedUser) {
      return NextResponse.json({ error: "المستخدم غير موجود" }, { status: 404 });
    }

    if (reportedUser.is_banned) {
      // Unban the user
      const { error: unbanError } = await supabaseAdmin.rpc("unban_user", {
        user_id: reportedUserId,
      });

      if (unbanError) {
        console.error("Error unbanning user:", unbanError);
        return NextResponse.json({ error: "فشل في فك البند" }, { status: 500 });
      }

      return NextResponse.json({ success: true, action: "unbanned" }, { status: 200 });
    } else {
      // Ban the user
      const { error: banError } = await supabaseAdmin.rpc("ban_user", {
        user_id: reportedUserId,
        ban_reason_param: "انتهاك شروط الاستخدام",
        banned_by_param: user.id,
      });

      if (banError) {
        console.error("Error banning user:", banError);
        return NextResponse.json({ error: "فشل في حظر المستخدم" }, { status: 500 });
      }

      return NextResponse.json({ success: true, action: "banned" }, { status: 200 });
    }
  } catch (error) {
    console.error("Error in ban API:", error);
    return NextResponse.json({ error: "حدث خطأ في الخادم" }, { status: 500 });
  }
}
