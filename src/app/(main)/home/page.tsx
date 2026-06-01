import Link from "next/link";
import { BookOpen, Video } from "lucide-react";
import { VideoCard } from "@/components/ui/VideoCard";
import { BookCard } from "@/components/ui/BookCard";
import { createClient } from "@/utils/supabase/server";
import { FadeInScroll } from "@/components/FadeInScroll";

const PLACEHOLDER_THUMBNAIL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360' viewBox='0 0 640 360'%3E%3Crect fill='%23e2e8f0' width='640' height='360'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='20'%3Eفيديو%3C/text%3E%3C/svg%3E";

const PLACEHOLDER_COVER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='480' viewBox='0 0 320 480'%3E%3Crect fill='%23e2e8f0' width='320' height='480'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='18'%3Eكتاب%3C/text%3E%3C/svg%3E";

type VideoRow = {
  id: string;
  title: string;
  thumbnail_url: string | null;
  duration: number | null;
  views_count: number | null;
  fathers: { name: string; image_url: string | null } | { name: string; image_url: string | null }[] | null;
};

type BookRow = {
  id: string;
  title: string;
  cover_image_url: string | null;
  author: string | null;
};

function resolveFatherName(
  fathers: VideoRow["fathers"]
): string {
  if (!fathers) return "غير محدد";
  if (Array.isArray(fathers)) {
    return fathers[0]?.name ?? "غير محدد";
  }
  return fathers.name ?? "غير محدد";
}

export default async function HomePage() {
  const supabase = await createClient();

  const [videosResult, booksResult] = await Promise.all([
    supabase
      .from("videos")
      .select("id, title, thumbnail_url, duration, views_count, fathers(name)")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("books")
      .select("id, title, cover_image_url, author")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const videos = (videosResult.data ?? []) as VideoRow[];
  const books = (booksResult.data ?? []) as BookRow[];

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <FadeInScroll delay={0}>
          <section className="mb-20">
            <div className="mb-8 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Video className="size-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  أحدث العظات
                </h2>
                <p className="text-sm text-muted-foreground">
                  أحدث المحتوى المنشور على المنصة
                </p>
              </div>
            </div>

            {videos.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
                <Video className="mb-4 size-12 text-muted-foreground/50" />
                <p className="max-w-md text-base font-medium text-muted-foreground">
                  لا توجد فيديوهات متاحة حالياً، سيتم إضافة المحتوى قريباً.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {videos.map((video) => (
                  <VideoCard
                    key={video.id}
                    id={video.id}
                    title={video.title ?? "بدون عنوان"}
                    fatherName={resolveFatherName(video.fathers)}
                    thumbnail={video.thumbnail_url ?? PLACEHOLDER_THUMBNAIL}
                    duration={video.duration ?? 0}
                    views={video.views_count ?? 0}
                  />
                ))}
              </div>
            )}
          </section>
        </FadeInScroll>

        <FadeInScroll delay={0.2}>
          <section className="mb-20">
            <div className="mb-8 flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <BookOpen className="size-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">
                  أحدث الكتب
                </h2>
                <p className="text-sm text-muted-foreground">
                  كتب روحية وعقائدية جديدة
                </p>
              </div>
            </div>

            {books.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
                <BookOpen className="mb-4 size-12 text-muted-foreground/50" />
                <p className="max-w-md text-base font-medium text-muted-foreground">
                  لا توجد كتب متاحة حالياً، سيتم إضافة المحتوى قريباً.
                </p>
              </div>
            ) : (
              <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 scrollbar-thin sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
                {books.map((book) => (
                  <Link
                    key={book.id}
                    href={`/books/${book.id}`}
                    className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl"
                  >
                    <BookCard
                      title={book.title}
                      author={book.author ?? "مؤلف غير معروف"}
                      cover={book.cover_image_url ?? PLACEHOLDER_COVER}
                    />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </FadeInScroll>
      </main>
    </>
  );
}
