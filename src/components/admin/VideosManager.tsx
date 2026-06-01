"use client";

import { useRef, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { AdminActionConfirm } from "@/components/admin/AdminActionConfirm";
import { FileUploadField } from "@/components/admin/FileUploadField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { SERMON_CATEGORIES } from "@/lib/constants";
import { deleteVideoAction, upsertVideoAction } from "@/app/actions/content-actions";
import {
  DELETE_DB_TOAST,
  throwIfDbError,
  toastDbPromise,
} from "@/lib/admin/db-toast";
import { createClient } from "@/lib/supabase/client";
import { uploadToStorage, validateFileForBucket } from "@/lib/supabase/storage";

const schema = z.object({
  title: z.string().min(2),
  videoUrl: z.string().url("رابط فيديو غير صالح"),
  thumbnailUrl: z.string().optional(),
  category: z.string().min(1),
  fatherId: z.string().optional(),
  isPublished: z.boolean(),
  duration: z.number().optional(),
});

export type VideoAdminRow = {
  id: string;
  title: string;
  category: string | null;
  is_published: boolean | null;
  thumbnail_url: string | null;
};

type FatherOption = { id: string; name: string };

const SAVE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من أنك تريد حفظ هذه التعديلات في قاعدة البيانات؟";

const DELETE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من حذف هذا الفيديو من قاعدة البيانات؟ لا يمكن التراجع عن هذا الإجراء.";

export function VideosManager({
  videos,
  fathers,
}: {
  videos: VideoAdminRow[];
  fathers: FatherOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<VideoAdminRow | null>(null);
  const [pending, startTransition] = useTransition();
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const pendingValuesRef = useRef<z.infer<typeof schema> | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      videoUrl: "",
      thumbnailUrl: "",
      category: "faith",
      fatherId: "",
      isPublished: false,
      duration: 0,
    },
  });

  async function openEdit(row: VideoAdminRow) {
    const supabase = createClient();
    const { data: full } = await supabase
      .from("videos")
      .select("*")
      .eq("id", row.id)
      .maybeSingle();

    setEditing(row);
    setThumbFile(null);
    form.reset({
      title: full?.title ?? row.title,
      videoUrl: full?.video_url ?? "",
      thumbnailUrl: full?.thumbnail_url ?? "",
      category: full?.category ?? "faith",
      fatherId: full?.father_id ?? "",
      isPublished: full?.is_published ?? false,
      duration: full?.duration ?? 0,
    });
    setOpen(true);
  }

  function openCreate() {
    setEditing(null);
    setThumbFile(null);
    form.reset({
      title: "",
      videoUrl: "",
      thumbnailUrl: "",
      category: "faith",
      fatherId: "",
      isPublished: false,
      duration: 0,
    });
    setOpen(true);
  }

  async function resolveThumbnail(url: string) {
    if (!thumbFile) return url;
    const v = validateFileForBucket(thumbFile, "thumbnails", 10 * 1024 * 1024);
    if (v) throw new Error(v);
    const supabase = createClient();
    const up = await uploadToStorage(
      supabase,
      "thumbnails",
      thumbFile,
      "videos"
    );
    if (up.error) throw new Error(up.error);
    return up.publicUrl ?? url;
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
        const thumbnailUrl = await resolveThumbnail(values.thumbnailUrl ?? "");
        const result = await upsertVideoAction({
          id: editing?.id,
          title: values.title,
          videoUrl: values.videoUrl,
          thumbnailUrl,
          category: values.category,
          fatherId: values.fatherId || null,
          isPublished: values.isPublished,
          duration: values.duration,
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
        const result = await deleteVideoAction(id);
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
          إضافة فيديو
        </Button>
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>العنوان</TableHead>
              <TableHead>التصنيف</TableHead>
              <TableHead>النشر</TableHead>
              <TableHead>إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {videos.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row?.title || 'Unknown Title'}</TableCell>
                <TableCell>{row.category ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={row.is_published ? "success" : "warning"}>
                    {row.is_published ? "منشور" : "مسودة"}
                  </Badge>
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
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "تعديل فيديو" : "إضافة فيديو"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(requestSave)} className="space-y-4">
            <div className="space-y-2">
              <Label>العنوان</Label>
              <Input {...form.register("title")} />
            </div>
            <div className="space-y-2">
              <Label>رابط الفيديو</Label>
              <Input dir="ltr" {...form.register("videoUrl")} />
              {form.formState.errors.videoUrl ? (
                <p className="text-sm text-destructive">
                  {form.formState.errors.videoUrl.message}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label>التصنيف</Label>
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SERMON_CATEGORIES.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-2">
              <Label>الأب</Label>
              <Controller
                control={form.control}
                name="fatherId"
                render={({ field }) => (
                  <Select
                    value={field.value || "none"}
                    onValueChange={(v) =>
                      field.onChange(v === "none" ? "" : v)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">بدون</SelectItem>
                      {fathers.map((f) => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <FileUploadField
              label="صورة مصغرة"
              accept="image/*"
              currentUrl={form.watch("thumbnailUrl") || undefined}
              urlValue={form.watch("thumbnailUrl")}
              onUrlChange={(v) => form.setValue("thumbnailUrl", v)}
              onFileSelect={setThumbFile}
            />
            <div className="space-y-2">
              <Label>المدة (ثوانٍ)</Label>
              <Input
                type="number"
                {...form.register("duration", { valueAsNumber: true })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>نشر الفيديو</Label>
              <Controller
                control={form.control}
                name="isPublished"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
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
