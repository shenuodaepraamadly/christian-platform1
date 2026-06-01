import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

async function CompleteProfileForm() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // SELF-HEALING: Check if user already has a valid full_name in database
  const { data: profile } = await supabase
    .from("users")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  // If user already has a full_name in DB, sync to JWT and redirect to home
  if (profile && profile.full_name && profile.full_name.trim() !== "") {
    const { error: updateError } = await supabase.auth.updateUser({
      data: { full_name: profile.full_name }
    });
    if (updateError) {
      console.error("COMPLETE_PROFILE_METADATA_SYNC_ERROR:", updateError.message);
    } else {
      console.log("COMPLETE_PROFILE: synced full_name from DB to JWT metadata");
    }
    redirect("/home");
  }

  // Import client components dynamically after server-side checks
  const CompleteProfileClientForm = (await import("./CompleteProfileClientForm")).default;
  return <CompleteProfileClientForm />;
}

export default function CompleteProfilePage() {
  return <CompleteProfileForm />;
}
