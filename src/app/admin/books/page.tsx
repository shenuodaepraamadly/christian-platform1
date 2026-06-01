import { BooksManager } from "@/components/admin/BooksManager";
import { createClient } from "@/utils/supabase/server";

export default async function AdminBooksPage() {
  const supabase = await createClient();
  const [books, fathers] = await Promise.all([
    supabase
      .from("books")
      .select("id, title, author, category, is_published, cover_image_url")
      .order("created_at", { ascending: false }),
    supabase.from("fathers").select("id, name").order("name"),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">إدارة الكتب</h1>
        <p className="text-muted-foreground">رفع الأغلفة وملفات PDF وربط الكتب بالآباء.</p>
      </div>
      <BooksManager books={books.data ?? []} fathers={fathers.data ?? []} />
    </div>
  );
}
