import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  ChevronRight,
  Download,
  FileText,
  Bookmark,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/DataState";
import { createClient } from "@/utils/supabase/server";
import { fetchBookDetail } from "@/lib/supabase/books";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function BookDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: book, error } = await fetchBookDetail(
    supabase,
    id,
    user?.id
  );

  if (error) {
    return (
      <>
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <ErrorState message={error} />
        </main>
      </>
    );
  }

  if (!book) {
    notFound();
  }

  const progress = book.readProgress;

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/books"
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-primary"
        >
          <ChevronRight className="size-4 rotate-180" />
          العودة إلى الكتب
        </Link>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <aside className="lg:col-span-4">
            <Card className="overflow-hidden bg-card shadow-md">
              <CardContent className="p-0">
                <div className="relative mx-auto aspect-[2/3] w-full max-w-xs overflow-hidden bg-muted">
                  <Image
                    src={book.cover_image_url}
                    alt={book.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 320px"
                    className="object-cover"
                    priority
                  />
                </div>
                <div className="space-y-3 border-t p-5 text-right">
                  {book.pages ? (
                    <p className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {book.pages}
                      </span>{" "}
                      صفحة
                    </p>
                  ) : null}
                  <p className="text-sm text-muted-foreground">
                    المؤلف:{" "}
                    <span className="font-semibold text-primary">
                      {book.author}
                    </span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </aside>

          <div className="space-y-6 text-right lg:col-span-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground">{book.title}</h1>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                {book.description}
              </p>
            </div>

            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <BookMarked className="size-4 text-primary" />
                    أكمل القراءة
                  </span>
                  <span className="text-sm font-bold text-primary">
                    {progress}%
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                {progress === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    جاري النزول قريباً — سيتم حفظ تقدم القراءة تلقائياً.
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-3">
              {book.pdfUrl ? (
                <Button asChild className="gap-2">
                  <a href={book.pdfUrl} target="_blank" rel="noopener noreferrer">
                    <FileText className="size-4" />
                    قراءة PDF
                  </a>
                </Button>
              ) : (
                <Button className="gap-2" disabled>
                  <FileText className="size-4" />
                  قراءة PDF
                </Button>
              )}
              {book.pdfUrl ? (
                <Button asChild variant="outline" className="gap-2">
                  <a href={book.pdfUrl} download>
                    <Download className="size-4" />
                    تحميل
                  </a>
                </Button>
              ) : (
                <Button variant="outline" className="gap-2" disabled>
                  <Download className="size-4" />
                  تحميل
                </Button>
              )}
              <Button variant="secondary" className="gap-2" disabled>
                <Bookmark className="size-4" />
                حفظ
              </Button>
            </div>

            {!book.pdfUrl ? (
              <Card className="bg-card">
                <CardContent className="flex items-start gap-3 p-5">
                  <BookOpen className="mt-0.5 size-5 shrink-0 text-primary" />
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      جاري النزول قريباً
                    </span>
                    <span className="mt-2 block">
                      ملف PDF سيتوفر بعد ربط Cloudinary.
                    </span>
                  </p>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </main>
    </>
  );
}
