"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

export async function updateProfileName(firstName: string, fatherName: string) {
  try {
    const supabase = await createClient();
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { success: false, error: "يجب تسجيل الدخول لتحديث الملف الشخصي." };
    }

    // Validate input
    if (!firstName?.trim() || !fatherName?.trim()) {
      return { success: false, error: "يرجى إدخال الاسم الأول واسم الأب." };
    }

    // Combine first name and father's name
    const fullName = `${firstName.trim()} ${fatherName.trim()}`.trim();

    // Update user's name in database
    const { data: updatedProfile, error: updateError } = await supabase
      .from("users")
      .update({ full_name: fullName })
      .eq("id", user.id)
      .select()
      .single();

    if (updateError) {
      console.error("PROFILE_UPDATE_ERROR:", updateError);
      return { success: false, error: "فشل تحديث الملف الشخصي. يرجى المحاولة مرة أخرى." };
    }

    // Verify the update actually affected a row (prevents silent RLS failures)
    if (!updatedProfile) {
      console.error("PROFILE_UPDATE_NO_ROWS_AFFECTED: No row was updated for user", user.id);
      return { success: false, error: "فشل تحديث الملف الشخصي. يرجى المحاولة مرة أخرى." };
    }

    // Update Supabase Auth metadata to keep JWT in sync with database
    // This prevents middleware from seeing stale data and causing redirect loops
    const { error: authUpdateError } = await supabase.auth.updateUser({
      data: { full_name: fullName }
    });

    if (authUpdateError) {
      console.error("AUTH_METADATA_UPDATE_ERROR:", authUpdateError);
      // Don't fail the entire operation if auth metadata update fails
      // The database update succeeded, so the user can still proceed
    }

    // Revalidate paths to ensure Next.js router cache is fully purged
    revalidatePath("/", "layout");
    revalidatePath("/profile");
    revalidatePath("/home");

    return { success: true };
  } catch (error) {
    console.error("PROFILE_UPDATE_UNEXPECTED_ERROR:", error);
    return { success: false, error: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى." };
  }
}
