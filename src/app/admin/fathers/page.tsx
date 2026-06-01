import { FathersManager } from "@/components/admin/FathersManager";
import { createClient } from "@/utils/supabase/server";

export default async function AdminFathersPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("fathers")
    .select("id, name, bio, avatar_url")
    .order("name", { ascending: true });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">إدارة الآباء</h1>
        <p className="text-muted-foreground">إضافة وتعديل وحذف بطاقات الآباء.</p>
      </div>
      <FathersManager fathers={data ?? []} />
    </div>
  );
}
