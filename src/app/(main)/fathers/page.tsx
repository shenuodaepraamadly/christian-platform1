"use client";



import { useEffect, useMemo, useState } from "react";

import { Users } from "lucide-react";

import SearchBar from "@/components/SearchBar";

import FatherCard from "@/components/FatherCard";

import {

  ComingSoonState,

  ErrorState,

  LoadingState,

} from "@/components/ui/DataState";

import { createClient } from "@/lib/supabase/client";

import { fetchFathersList } from "@/lib/supabase/fathers";

import type { FatherListItem } from "@/lib/types/content";



export default function FathersPage() {

  const [fathers, setFathers] = useState<FatherListItem[]>([]);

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

        const result = await fetchFathersList(supabase);

        if (cancelled) return;



        if (result.error) {

          setError(result.error);

          setFathers([]);

        } else {

          setFathers(result.data);

        }

      } catch {

        if (!cancelled) {

          setError("تعذّر تحميل قائمة الآباء. حاول مرة أخرى.");

          setFathers([]);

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



  const filteredFathers = useMemo(() => {

    const q = query.trim().toLowerCase();

    if (!q) return fathers;

    return fathers.filter(

      (f) =>

        f.name.toLowerCase().includes(q) || f.bio.toLowerCase().includes(q)

    );

  }, [query, fathers]);



  return (

    <>

      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">

        <header className="mb-12">

          <div className="mb-8 flex items-center gap-3">

            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">

              <Users className="size-5" />

            </div>

            <div>

              <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">

                الآباء الروحيون

              </h1>

              <p className="text-sm text-muted-foreground">

                اكتشف عظات وكتب وسلاسل آباء الكنيسة

              </p>

            </div>

          </div>

          <SearchBar />

        </header>



        {loading ? (

          <LoadingState />

        ) : error ? (

          <ErrorState message={error} />

        ) : fathers.length === 0 ? (

          <ComingSoonState icon={<Users className="size-12" />} />

        ) : filteredFathers.length === 0 ? (

          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-20 text-center">

            <Users className="mb-4 size-12 text-muted-foreground/40" />

            <p className="font-medium text-muted-foreground">

              لا توجد نتائج مطابقة لبحثك.

            </p>

          </div>

        ) : (

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

            {filteredFathers.map((father) => (

              <FatherCard

                key={father.id}

                id={father.id}

                name={father.name}

                bio={father.bio}

                avatar={father.avatar_url}

              />

            ))}

          </div>

        )}

      </main>

    </>

  );

}

