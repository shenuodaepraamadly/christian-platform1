"use client";

import { useEffect } from "react";
import { applyThemeToDocument, type PlatformTheme } from "@/lib/supabase/platform-settings";

export function ThemeProvider({ theme }: { theme: PlatformTheme | null }) {
  useEffect(() => {
    if (theme) {
      applyThemeToDocument(theme);
    }
  }, [theme]);

  return null;
}
