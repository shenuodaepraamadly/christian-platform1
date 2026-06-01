"use client";

import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/client";

export function SignOutButton() {
  const handleSignOut = async () => {
    const supabase = await createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <Button
      onClick={handleSignOut}
      variant="outline"
      className="w-full"
    >
      تسجيل الخروج
    </Button>
  );
}
