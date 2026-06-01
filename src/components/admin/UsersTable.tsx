"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminUserRow } from "@/lib/supabase/admin-users";
import { ADMIN_USERS_PAGE_SIZE } from "@/lib/supabase/admin-users";

type UsersTableProps = {
  users: AdminUserRow[];
  total: number;
  page: number;
  search: string;
  showPromote?: boolean;
};

export function UsersTable({
  users,
  total,
  page,
  search,
  showPromote = false,
}: UsersTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(search);
  
  const [pending, startTransition] = useTransition();
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_USERS_PAGE_SIZE));

  function navigate(nextPage: number, nextSearch?: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(nextPage));
    if (nextSearch !== undefined) {
      if (nextSearch) params.set("q", nextSearch);
      else params.delete("q");
    }
    router.push(`?${params.toString()}`);
  }

  async function handlePromote(userId: string) {
    const { promoteUserToEmployeeAction } = await import(
      "@/app/system-admin/actions"
    );
    startTransition(async () => {
      const result = await promoteUserToEmployeeAction(userId);
      if ("error" in result && result.error) {
        toast.error(result.error);
        return;
      }
      if (!("success" in result) || !result.success) {
        toast.error("تعذّر تنفيذ العملية.");
        return;
      }
      toast.success("تم الحفظ بنجاح");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(1, query);
        }}
      >
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pr-10"
            placeholder="بحث بالاسم، البريد، UUID أو بداية المعرّف..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={pending}>
          بحث
        </Button>
      </form>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الاسم</TableHead>
              <TableHead>المعرّف</TableHead>
              <TableHead>متابعون</TableHead>
              <TableHead>يتابع</TableHead>
              <TableHead>الدور</TableHead>
              {showPromote ? <TableHead>إجراء</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={showPromote ? 6 : 5} className="text-center text-muted-foreground">
                  لا توجد نتائج.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    {user.full_name ?? "—"}
                  </TableCell>
                  <TableCell className="font-mono text-xs" dir="ltr">
                    {user.id.slice(0, 8)}…
                  </TableCell>
                  <TableCell>{user.followers_count}</TableCell>
                  <TableCell>{user.following_count}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{user.role}</Badge>
                  </TableCell>
                  {showPromote ? (
                    <TableCell>
                      {user.role === "user" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => handlePromote(user.id)}
                        >
                          ترقية لموظف
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          صفحة {page} من {totalPages} — {total} مستخدم
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || pending}
            onClick={() => navigate(page - 1)}
          >
            <ChevronRight className="size-4" />
            السابق
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages || pending}
            onClick={() => navigate(page + 1)}
          >
            التالي
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
