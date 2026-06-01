import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // WHY: Reject open redirects — only allow same-origin relative paths
  const nextParam = searchParams.get("next") ?? "/home";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/home";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // SELF-HEALING: Query database to sync JWT metadata with actual profile data
        const { data: profile } = await supabase
          .from("users")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();

        // If user has a full_name in DB, sync it to JWT metadata
        if (profile && profile.full_name && profile.full_name.trim() !== "") {
          const { error: updateError } = await supabase.auth.updateUser({
            data: { full_name: profile.full_name }
          });
          if (updateError) {
            console.error("AUTH_CALLBACK_METADATA_SYNC_ERROR:", updateError.message);
          } else {
            console.log("AUTH_CALLBACK: synced full_name from DB to JWT metadata");
          }
          console.log("AUTH_CALLBACK: session exchanged, redirecting to", next);
          return NextResponse.redirect(`${origin}${next}`);
        }

        // If full_name is null/empty in DB, force redirect to complete-profile
        console.log("AUTH_CALLBACK: user missing full_name in DB, redirecting to /complete-profile");
        return NextResponse.redirect(`${origin}/complete-profile`);
      }

      console.log("AUTH_CALLBACK: session exchanged, redirecting to", next);
      return NextResponse.redirect(`${origin}${next}`);
    }

    console.log("AUTH_CALLBACK_ERROR:", error.message);
  }

  return NextResponse.redirect(`${origin}/login?error=oauth`);
}
