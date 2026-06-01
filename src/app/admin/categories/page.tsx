import { CategoriesManagement } from "@/components/admin/CategoriesManagement";
import { isCategoryType, type CategoryRow } from "@/lib/types/category";
import { createClient } from "@/utils/supabase/server";

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, type")
    .order("name", { ascending: true });

  const categories: CategoryRow[] = (data ?? []).flatMap((row) => {
    if (!isCategoryType(row.type)) {
      return [];
    }
    return [{ id: row.id, name: row.name, type: row.type }];
  });

  return (
    <div className="space-y-6 bg-background text-foreground">
      <div>
        <h1 className="text-2xl font-bold">إدارة التصنيفات</h1>
        <p className="text-muted-foreground">
          إضافة وتعديل وحذف تصنيفات الفيديو والكتب ({categories.length}{" "}
          تصنيف).
        </p>
      </div>
      {error ? (
        <p className="text-sm text-destructive">{error.message}</p>
      ) : (
        <CategoriesManagement categories={categories} />
      )}
    </div>
  );
}
