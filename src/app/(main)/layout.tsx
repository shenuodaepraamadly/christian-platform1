import { HomeNavbar } from "@/components/ui/HomeNavbar";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Check if user is banned
  if (user) {
    const { data: userData } = await supabase
      .from("users")
      .select("is_banned")
      .eq("id", user.id)
      .single();

    if (userData?.is_banned) {
      redirect("/banned");
    }
  }

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30">
      <HomeNavbar />
      {children}
    </div>
  );
}
