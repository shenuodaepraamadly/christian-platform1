"use client";



import { useEffect, useMemo, useState } from "react";

import { BookOpen } from "lucide-react";

import SearchBar from "@/components/SearchBar";

import BookCard from "@/components/BookCard";

import {

  ComingSoonState,

  ErrorState,

  LoadingState,

} from "@/components/ui/DataState";

import { BOOK_CATEGORIES } from "@/lib/constants";

import { createClient } from "@/lib/supabase/client";

import { fetchBooksList } from "@/lib/supabase/books";

import type { BookListItem } from "@/lib/types/content";



export default function BooksPage() {

  const [books, setBooks] = useState<BookListItem[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");



  useEffect(() => {

    let cancelled = false;



    async function load() {

      setLoading(true);

      setError(null);



      try {

        const supabase = createClient();

        const result = await fetchBooksList(supabase);

        if (cancelled) return;



        if (result.error) {

          setError(result.error);

          setBooks([]);

        } else {

          setBooks(result.data);

        }

      } catch {

        if (!cancelled) {

          setError("تعذّر تحميل الكتب. حاول مرة أخرى.");

          setBooks([]);

        }

      } finally {

        if (!cancelled) setLoading(false);

      }

    }



    load();

    return () => {

      cancelled = true;

    };

  }, []);



  const filteredBooks = useMemo(() => {

    const q = query.trim().toLowerCase();

    if (!q) return books;

    return books.filter(

      (b) =>

        b.title.toLowerCase().includes(q) ||

        b.author.toLowerCase().includes(q) ||

        b.description.toLowerCase().includes(q)

    );

  }, [query, books]);



  const booksByCategory = useMemo(() => {

    return BOOK_CATEGORIES.map((category) => ({

      ...category,

      books: filteredBooks.filter((b) => b.category === category.id),

    }));

  }, [filteredBooks]);



  const hasAnyBooks = books.length > 0;

  const hasSearchResults = filteredBooks.length > 0;



  return (

    <>

      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">

        <header className="mb-12">

          <div className="mb-8 flex items-center gap-3">

            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">

              <BookOpen className="size-5" />

            </div>

            <div>

              <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">

                مكتبة الكتب

              </h1>

              <p className="text-sm text-muted-foreground">

                كتب روحية وعقائدية وتاريخية منظمة حسب التصنيف

              </p>

            </div>

          </div>

          <SearchBar />

        </header>



        {loading ? (

          <LoadingState />

        ) : error ? (

          <ErrorState message={error} />

        ) : !hasAnyBooks ? (

          <ComingSoonState icon={<BookOpen className="size-12" />} />

        ) : !hasSearchResults ? (

          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-20 text-center">

            <BookOpen className="mb-4 size-12 text-muted-foreground/40" />

            <p className="font-medium text-muted-foreground">

              لا توجد كتب مطابقة لبحثك.

            </p>

          </div>

        ) : (

          <div className="space-y-16">

            {booksByCategory.map((section) => (

              <section key={section.id}>

                <h2 className="mb-8 text-xl font-semibold text-foreground">

                  {section.label}

                </h2>

                {section.books.length === 0 ? (

                  <ComingSoonState className="py-12" />

                ) : (

                  <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-2 scrollbar-thin sm:-mx-6 sm:px-6">

                    {section.books.map((book) => (

                      <BookCard

                        key={book.id}

                        id={book.id}

                        title={book.title}

                        author={book.author}

                        description={book.description}

                        cover={book.cover_image_url}

                        variant="scroll"

                      />

                    ))}

                  </div>

                )}

              </section>

            ))}

          </div>

        )}

      </main>

    </>

  );

}

