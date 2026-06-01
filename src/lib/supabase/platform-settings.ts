import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseErrorMessage } from "@/lib/supabase/resolve-relation";

export type PlatformTheme = {
  id: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  updatedAt: string;
};

type PlatformSettingsRow = {
  id: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  updated_at: string;
};

function mapRow(row: PlatformSettingsRow): PlatformTheme {
  return {
    id: row.id,
    primaryColor: row.primary_color,
    secondaryColor: row.secondary_color,
    accentColor: row.accent_color,
    updatedAt: row.updated_at,
  };
}

export async function fetchPlatformTheme(
  supabase: SupabaseClient
): Promise<{ data: PlatformTheme | null; error: string | null }> {
  const { data, error } = await supabase
    .from("platform_settings")
    .select("id, primary_color, secondary_color, accent_color, updated_at")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return { data: null, error: getSupabaseErrorMessage(error) };
  }

  if (!data) {
    return { data: null, error: null };
  }

  return { data: mapRow(data as PlatformSettingsRow), error: null };
}

export async function updatePlatformTheme(
  supabase: SupabaseClient,
  settingsId: string,
  colors: Pick<PlatformTheme, "primaryColor" | "secondaryColor" | "accentColor">,
  updatedBy: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("platform_settings")
    .update({
      primary_color: colors.primaryColor,
      secondary_color: colors.secondaryColor,
      accent_color: colors.accentColor,
      updated_at: new Date().toISOString(),
      updated_by: updatedBy,
    })
    .eq("id", settingsId);

  return { error: error ? getSupabaseErrorMessage(error) : null };
}

export function applyThemeToDocument(theme: PlatformTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--primary", theme.primaryColor);
  root.style.setProperty("--secondary", theme.secondaryColor);
  root.style.setProperty("--accent", theme.accentColor);
  root.style.setProperty("--ring", theme.primaryColor);
}
