"use client";

import { useRef, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/app/actions/content-actions";
import { AdminActionConfirm } from "@/components/admin/AdminActionConfirm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DELETE_DB_TOAST,
  throwIfDbError,
  toastDbPromise,
} from "@/lib/admin/db-toast";
import {
  CATEGORY_TYPE_LABELS,
  CATEGORY_TYPES,
  type CategoryRow,
  type CategoryType,
} from "@/lib/types/category";

const schema = z.object({
  name: z.string().min(2, "الاسم مطلوب"),
  type: z.enum(["video", "book"]),
});

const SAVE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من أنك تريد حفظ هذه التعديلات في قاعدة البيانات؟";

const DELETE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من حذف هذا التصنيف من قاعدة البيانات؟ لا يمكن التراجع عن هذا الإجراء.";

type CategoriesManagementProps = {
  categories: CategoryRow[];
};

export function CategoriesManagement({ categories }: CategoriesManagementProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const pendingValuesRef = useRef<z.infer<typeof schema> | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", type: "video" },
  });

  function openCreate() {
    setEditing(null);
    form.reset({ name: "", type: "video" });
    setOpen(true);
  }

  function openEdit(row: CategoryRow) {
    setEditing(row);
    form.reset({ name: row.name, type: row.type });
    setOpen(true);
  }

  function requestSave(values: z.infer<typeof schema>) {
    pendingValuesRef.current = values;
    setConfirmSaveOpen(true);
  }

  function confirmSave() {
    const values = pendingValuesRef.current;
    if (!values) return;

    setConfirmSaveOpen(false);

    startTransition(() => {
      void toastDbPromise(async () => {
        const result = editing
          ? await updateCategoryAction(editing.id, values.name, values.type)
          : await createCategoryAction(values.name, values.type);
        throwIfDbError(result);
        setOpen(false);
        router.refresh();
        return result;
      });
    });
  }

  function confirmDelete() {
    if (!deleteId) return;

    const id = deleteId;
    setDeleteId(null);

    startTransition(() => {
      void toastDbPromise(async () => {
        const result = await deleteCategoryAction(id);
        throwIfDbError(result);
        router.refresh();
        return result;
      }, DELETE_DB_TOAST);
    });
  }

  function renderTypeSelect() {
    return CATEGORY_TYPES.map((type) => (
      <SelectItem key={type} value={type}>
        {CATEGORY_TYPE_LABELS[type]}
      </SelectItem>
    ));
  }

  return (
    <>
      <AdminActionConfirm
        open={confirmSaveOpen}
        onOpenChange={setConfirmSaveOpen}
        description={SAVE_CONFIRM_DESCRIPTION}
        onConfirm={confirmSave}
        confirmDisabled={pending}
      />

      <AdminActionConfirm
        open={deleteId !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setDeleteId(null);
        }}
        description={DELETE_CONFIRM_DESCRIPTION}
        onConfirm={confirmDelete}
        confirmDisabled={pending}
      />

      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          إضافة تصنيف
        </Button>
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الاسم</TableHead>
              <TableHead>النوع</TableHead>
              <TableHead>إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={3}
                  className="text-center text-muted-foreground"
                >
                  لا توجد تصنيفات.
                </TableCell>
              </TableRow>
            ) : (
              categories.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell>{CATEGORY_TYPE_LABELS[row.type]}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(row)}
                      >
                        <Pencil className="size-4" />
                        تعديل
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={pending}
                        onClick={() => setDeleteId(row.id)}
                      >
                        <Trash2 className="size-4" />
                        حذف
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "تعديل تصنيف" : "إضافة تصنيف"}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit(requestSave)}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label>الاسم</Label>
              <Input {...form.register("name")} disabled={pending} />
              {form.formState.errors.name ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label>النوع</Label>
              <Select
                value={form.watch("type")}
                onValueChange={(value) =>
                  form.setValue("type", value as CategoryType, {
                    shouldValidate: true,
                  })
                }
                disabled={pending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>{renderTypeSelect()}</SelectContent>
              </Select>
              {form.formState.errors.type ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.type.message}
                </p>
              ) : null}
            </div>
            <Button type="submit" disabled={pending} className="w-full">
              حفظ
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
