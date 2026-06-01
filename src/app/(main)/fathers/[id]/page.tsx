"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  BookOpen,
  ChevronRight,
  Film,
  Layers,
  Quote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VideoCard } from "@/components/ui/VideoCard";
import BookCard from "@/components/BookCard";
import {
  ComingSoonState,
  ErrorState,
  LoadingState,
} from "@/components/ui/DataState";
import { cn } from "@/lib/utils";
import {
  SERMON_CATEGORIES,
  type SermonCategoryId,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { fetchFatherDetail } from "@/lib/supabase/fathers";
import type { FatherDetailData } from "@/lib/supabase/fathers";

export default function FatherDetailPage() {
  const params = useParams<{ id: string }>();
  const fatherId = params.id;

  const [detail, setDetail] = useState<FatherDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [activeCategory, setActiveCategory] = useState<SermonCategoryId | "all">(
    "all"
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setNotFound(false);

      try {
        const supabase = createClient();
        const result = await fetchFatherDetail(supabase, fatherId);
        if (cancelled) return;

        if (result.error) {
          setError(result.error);
          setDetail(null);
        } else if (!result.data) {
          setNotFound(true);
          setDetail(null);
        } else {
          setDetail(result.data);
        }
      } catch {
        if (!cancelled) {
          setError("تعذّر تحميل صفحة الأب. حاول مرة أخرى.");
          setDetail(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (fatherId) load();
    return () => {
      cancelled = true;
    };
  }, [fatherId]);

  const filteredVideos = useMemo(() => {
    if (!detail) return [];
    if (activeCategory === "all") return detail.videos;
    return detail.videos.filter((v) => v.category === activeCategory);
  }, [detail, activeCategory]);

  if (loading) {
    return (
      <>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <LoadingState />
        </main>
      </>
    );
  }

  if (error) {
    return (
      <>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <ErrorState message={error} />
        </main>
      </>
    );
  }

  if (notFound || !detail) {
    return (
      <>
        <main className="mx-auto max-w-7xl px-4 py-20 text-center">
          <p className="text-lg font-medium text-muted-foreground">
            لم يتم العثور على هذا الأب.
          </p>
          <Link href="/fathers" className="mt-4 inline-block">
            <Button variant="outline">العودة إلى الآباء</Button>
          </Link>
        </main>
      </>
    );
  }

  const { father, books, quotes } = detail;

  return (
    <>
      <section className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="relative size-32 shrink-0 overflow-hidden rounded-2xl ring-4 ring-primary/10 sm:size-40">
            <Image
              src={father.avatar_url}
              alt={father.name}
              fill
              sizes="160px"
              className="object-cover"
              priority
            />
          </div>
          <div className="flex-1 text-right">
            <Link
              href="/fathers"
              className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-primary"
            >
              <ChevronRight className="size-4 rotate-180" />
              جميع الآباء
            </Link>
            <h1 className="text-3xl font-bold text-foreground">{father.name}</h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
              {father.bio}
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Tabs defaultValue="sermons" dir="rtl">
          <TabsList className="mb-6 h-auto min-h-10 w-full flex-wrap justify-start gap-1 p-1">
            <TabsTrigger value="sermons" className="gap-1.5">
              <Film className="size-4" />
              عظات
            </TabsTrigger>
            <TabsTrigger value="books" className="gap-1.5">
              <BookOpen className="size-4" />
              كتب
            </TabsTrigger>
            <TabsTrigger value="series" className="gap-1.5">
              <Layers className="size-4" />
              سلاسل
            </TabsTrigger>
            <TabsTrigger value="quotes" className="gap-1.5">
              <Quote className="size-4" />
              اقتباسات
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sermons" className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <CategoryChip
                active={activeCategory === "all"}
                onClick={() => setActiveCategory("all")}
                label="الكل"
              />
              {SERMON_CATEGORIES.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  active={activeCategory === cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  label={cat.label}
                />
              ))}
            </div>

            {filteredVideos.length === 0 ? (
              <ComingSoonState />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredVideos.map((video) => (
                  <Link
                    key={video.id}
                    href={`/watch/${video.id}`}
                    className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <VideoCard
                      id={video.id}
                      title={video.title}
                      fatherName={video.fatherName}
                      thumbnail={video.thumbnail}
                      duration={video.duration}
                      views={video.views}
                    />
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="books">
            {books.length === 0 ? (
              <ComingSoonState />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {books.map((book) => (
                  <BookCard
                    key={book.id}
                    id={book.id}
                    title={book.title}
                    author={book.author}
                    description={book.description}
                    cover={book.cover_image_url}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="series">
            <ComingSoonState icon={<Layers className="size-10" />} />
          </TabsContent>

          <TabsContent value="quotes">
            {quotes.length === 0 ? (
              <ComingSoonState />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {quotes.map((quote) => (
                  <Card
                    key={quote.id}
                    className="border-r-4 border-r-primary bg-card"
                  >
                    <CardContent className="p-5 text-right">
                      <Quote className="mb-2 size-5 text-primary/60" />
                      <p className="text-base font-medium leading-relaxed text-foreground">
                        &ldquo;{quote.text}&rdquo;
                      </p>
                      {quote.source ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          — {quote.source}
                        </p>
                      ) : null}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </>
  );
}

function CategoryChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-1.5 text-sm font-medium transition",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-sm"
          : "border-border bg-white text-muted-foreground hover:border-primary/40 hover:text-foreground"
      )}
    >
      {label}
    </button>
  );
}
