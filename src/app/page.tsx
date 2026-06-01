import { LandingPageClient } from "./LandingPageClient";
import { createClient } from "@/utils/supabase/server";

type Video = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: number | null;
  views_count: number | null;
  fathers: { name: string | null; image_url: string | null }[] | null;
};

export default async function Home() {
  const supabase = await createClient();

  const { data: videos } = await supabase
    .from("videos")
    .select("id, title, thumbnail_url, duration, views_count, fathers(name, image_url)")
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(6);

  return <LandingPageClient videos={(videos as Video[]) ?? []} />;
}
