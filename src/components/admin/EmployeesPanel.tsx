"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  demoteEmployeeAction,
  promoteUserToEmployeeAction,
} from "@/app/system-admin/actions";

const promoteSchema = z.object({
  userId: z.string().uuid("أدخل UUID صالحاً للمستخدم"),
});

type EmployeeRow = {
  id: string;
  name: string | null;
  email: string | null;
};

type EmployeesPanelProps = {
  employees: EmployeeRow[];
};

export function EmployeesPanel({ employees }: EmployeesPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof promoteSchema>>({
    resolver: zodResolver(promoteSchema),
    defaultValues: { userId: "" },
  });

  function onPromote(values: z.infer<typeof promoteSchema>) {
    startTransition(async () => {
      let userId = values.userId.trim();
      if (!userId.includes("-")) {
        toast.error("استخدم UUID كامل للمستخدم من جدول المستخدمين.");
        return;
      }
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
      reset();
      router.refresh();
    });
  }

  function onDemote(userId: string) {
    startTransition(async () => {
      const result = await demoteEmployeeAction(userId);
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
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="rounded-lg border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold">ترقية مستخدم إلى موظف</h2>
        <form onSubmit={handleSubmit(onPromote)} className="space-y-4" suppressHydrationWarning>
          <div className="space-y-2">
            <Label htmlFor="userId">معرّف المستخدم (UUID)</Label>
            <Input
              id="userId"
              dir="ltr"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              {...register("userId")}
            />
            {errors.userId ? (
              <p className="text-sm text-destructive">{errors.userId.message}</p>
            ) : null}
          </div>
          <Button type="submit" disabled={pending}>
            ترقية إلى employee
          </Button>
        </form>
        <p className="mt-3 text-xs text-muted-foreground">
          انسخ UUID من صفحة المستخدمين. يمكن ترقية حسابات بدور user فقط.
        </p>
      </div>

      <div className="rounded-lg border bg-card">
        <div className="border-b p-4">
          <h2 className="text-lg font-semibold">الموظفون الحاليون</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الاسم</TableHead>
              <TableHead>البريد</TableHead>
              <TableHead>إجراء</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {employees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground">
                  لا يوجد موظفون بعد.
                </TableCell>
              </TableRow>
            ) : (
              employees.map((emp) => (
                <TableRow key={emp.id}>
                  <TableCell>{emp.name ?? "—"}</TableCell>
                  <TableCell>{emp.email ?? "—"}</TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={pending}
                      onClick={() => onDemote(emp.id)}
                    >
                      إلغاء الصلاحية
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
