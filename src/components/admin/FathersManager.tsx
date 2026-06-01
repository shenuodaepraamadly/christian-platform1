"use client";

import { useRef, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { FileUploadField } from "@/components/admin/FileUploadField";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  deleteFatherAction,
  upsertFatherAction,
} from "@/app/actions/content-actions";
import {
  DELETE_DB_TOAST,
  throwIfDbError,
  toastDbPromise,
} from "@/lib/admin/db-toast";
import { createClient } from "@/lib/supabase/client";
import { uploadToStorage, validateFileForBucket } from "@/lib/supabase/storage";
import { useRouter } from "next/navigation";

const schema = z.object({
  name: z.string().min(2, "الاسم مطلوب"),
  bio: z.string().optional(),
  avatarUrl: z.string().optional(),
});

const SAVE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من أنك تريد حفظ هذه التعديلات في قاعدة البيانات؟";

const DELETE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من حذف هذا الأب من قاعدة البيانات؟ لا يمكن التراجع عن هذا الإجراء.";

export type FatherAdminRow = {
  id: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
};

export function FathersManager({ fathers }: { fathers: FatherAdminRow[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FatherAdminRow | null>(null);
  const [pending, startTransition] = useTransition();
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const pendingValuesRef = useRef<z.infer<typeof schema> | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", bio: "", avatarUrl: "" },
  });

  function openCreate() {
    setEditing(null);
    setAvatarFile(null);
    form.reset({ name: "", bio: "", avatarUrl: "" });
    setOpen(true);
  }

  function openEdit(row: FatherAdminRow) {
    setEditing(row);
    setAvatarFile(null);
    form.reset({
      name: row.name,
      bio: row.bio ?? "",
      avatarUrl: row.avatar_url ?? "",
    });
    setOpen(true);
  }

  async function resolveAvatarUrl(current: string): Promise<string> {
    if (avatarFile) {
      const validation = validateFileForBucket(avatarFile, "avatars", 5 * 1024 * 1024);
      if (validation) throw new Error(validation);
      const supabase = createClient();
      const { publicUrl, error } = await uploadToStorage(
        supabase,
        "avatars",
        avatarFile,
        "fathers"
      );
      if (error || !publicUrl) throw new Error(error ?? "فشل الرفع");
      return publicUrl;
    }
    return current;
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
        const avatarUrl = await resolveAvatarUrl(values.avatarUrl ?? "");
        const result = await upsertFatherAction({
          id: editing?.id,
          name: values.name,
          bio: values.bio ?? "",
          avatarUrl,
        });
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
        const result = await deleteFatherAction(id);
        throwIfDbError(result);
        router.refresh();
        return result;
      }, DELETE_DB_TOAST);
    });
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
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        description={DELETE_CONFIRM_DESCRIPTION}
        onConfirm={confirmDelete}
        confirmDisabled={pending}
      />

      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          إضافة أب
        </Button>
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الاسم</TableHead>
              <TableHead>نبذة</TableHead>
              <TableHead>إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fathers.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground">
                  {row.bio ?? "—"}
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={pending}
                      onClick={() => setDeleteId(row.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "تعديل أب" : "إضافة أب"}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit(requestSave)}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label>الاسم</Label>
              <Input {...form.register("name")} />
              {form.formState.errors.name ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label>نبذة</Label>
              <Textarea rows={4} {...form.register("bio")} />
            </div>
            <FileUploadField
              label="صورة الأب"
              accept="image/*"
              currentUrl={form.watch("avatarUrl") || undefined}
              urlValue={form.watch("avatarUrl")}
              onUrlChange={(v) => form.setValue("avatarUrl", v, { shouldValidate: true })}
              onFileSelect={setAvatarFile}
            />
            <Button type="submit" disabled={pending} className="w-full">
              حفظ
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
