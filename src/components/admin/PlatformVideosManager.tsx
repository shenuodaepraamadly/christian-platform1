"use client";

import { useRef, useState, useTransition, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2, Upload, X, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { CldUploadWidget } from "next-cloudinary";
import { AdminActionConfirm } from "@/components/admin/AdminActionConfirm";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deletePlatformVideoAction, upsertPlatformVideoAction } from "@/app/actions/content-actions";
import {
  DELETE_DB_TOAST,
  throwIfDbError,
  toastDbPromise,
} from "@/lib/admin/db-toast";

const schema = z.object({
  title: z.string().min(2, "العنوان مطلوب"),
  description: z.string().optional(),
  thumbnailUrl: z.string().min(1, "صورة مصغرة مطلوبة"),
  videoUrl: z.string().min(1, "فيديو مطلوب"),
  duration: z.number().optional(),
});

export type PlatformVideoAdminRow = {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string;
  video_url: string;
  duration: number | null;
  views_count: number | null;
  created_at: string;
};

const SAVE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من أنك تريد حفظ هذا الفيديو في قاعدة البيانات؟";

const DELETE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من حذف هذا الفيديو من قاعدة البيانات؟ لا يمكن التراجع عن هذا الإجراء.";

export function PlatformVideosManager({
  videos,
}: {
  videos: PlatformVideoAdminRow[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PlatformVideoAdminRow | null>(null);
  const [pending, startTransition] = useTransition();
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const pendingValuesRef = useRef<z.infer<typeof schema> | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      thumbnailUrl: "",
      videoUrl: "",
      duration: 0,
    },
  });

  // Memoize upload options to prevent re-renders from breaking widget iframe
  const thumbnailUploadOptions = useMemo(
    () => ({
      maxFiles: 1,
      resourceType: "image" as const,
      sources: ["local", "url"] as ("local" | "url")[],
      multiple: false,
      maxFileSize: 10485760, // 10MB
    }),
    []
  );

  const videoUploadOptions = useMemo(
    () => ({
      maxFiles: 1,
      resourceType: "video" as const,
      sources: ["local", "url"] as ("local" | "url")[],
      multiple: false,
      maxFileSize: 524288000, // 500MB
    }),
    []
  );

  async function openEdit(row: PlatformVideoAdminRow) {
    setEditing(row);
    form.reset({
      title: row.title,
      description: row.description ?? "",
      thumbnailUrl: row.thumbnail_url,
      videoUrl: row.video_url,
      duration: row.duration ?? 0,
    });
    setOpen(true);
  }

  function openCreate() {
    setEditing(null);
    form.reset({
      title: "",
      description: "",
      thumbnailUrl: "",
      videoUrl: "",
      duration: 0,
    });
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
        const result = await upsertPlatformVideoAction({
          id: editing?.id,
          title: values.title,
          description: values.description ?? "",
          thumbnailUrl: values.thumbnailUrl,
          videoUrl: values.videoUrl,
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
        const result = await deletePlatformVideoAction(id);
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
          <Plus className="size-4 ml-2" />
          إضافة فيديو
        </Button>
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>العنوان</TableHead>
              <TableHead>الوصف</TableHead>
              <TableHead>المدة</TableHead>
              <TableHead>المشاهدات</TableHead>
              <TableHead>إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {videos.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.title}</TableCell>
                <TableCell className="max-w-xs truncate">
                  {row.description || "—"}
                </TableCell>
                <TableCell>
                  {row.duration ? `${Math.floor(row.duration / 60)}:${(row.duration % 60).toString().padStart(2, '0')}` : "—"}
                </TableCell>
                <TableCell>{row.views_count ?? 0}</TableCell>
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

      <Dialog open={open} onOpenChange={setOpen} modal={false}>
        <DialogContent
          aria-describedby={undefined}
          onInteractOutside={(e) => e.preventDefault()}
          className="max-h-[90vh] max-w-2xl overflow-y-auto"
        >
          <DialogHeader>
            <DialogTitle>{editing ? "تعديل فيديو" : "إضافة فيديو جديد"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(requestSave)} className="space-y-4">
            <div className="space-y-2">
              <Label>العنوان *</Label>
              <Input {...form.register("title")} placeholder="عنوان الفيديو" />
              {form.formState.errors.title && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>الوصف</Label>
              <Textarea
                {...form.register("description")}
                placeholder="وصف الفيديو"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>صورة مصغرة *</Label>
              {form.watch("thumbnailUrl") ? (
                <div className="relative overflow-hidden rounded-lg border bg-muted/30 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.watch("thumbnailUrl")}
                    alt="Thumbnail"
                    className="mx-auto max-h-48 object-contain"
                  />
                  <div className="absolute top-2 right-2 flex gap-2">
                    <div className="flex items-center gap-1 rounded bg-primary px-2 py-1 text-xs text-primary-foreground">
                      <Check className="size-3" />
                      تم الرفع
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() => {
                        form.setValue("thumbnailUrl", "");
                      }}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <CldUploadWidget
                  uploadPreset="image_my"
                  options={thumbnailUploadOptions}
                  onSuccess={(result: any) => {
                    if (result?.info?.secure_url) {
                      form.setValue("thumbnailUrl", result.info.secure_url);
                    }
                  }}
                >
                  {({ open }) => (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        e.preventDefault();
                        open();
                      }}
                      className="w-full"
                    >
                      <Upload className="size-4 ml-2" />
                      رفع صورة مصغرة
                    </Button>
                  )}
                </CldUploadWidget>
              )}
              {form.formState.errors.thumbnailUrl && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.thumbnailUrl.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>فيديو *</Label>
              {form.watch("videoUrl") ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between rounded-lg border bg-muted/30 p-3">
                    <div className="flex items-center gap-2">
                      <Check className="size-4 text-green-500" />
                      <span className="text-sm text-muted-foreground">
                        تم رفع الفيديو بنجاح
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        form.setValue("videoUrl", "");
                        form.setValue("duration", 0);
                      }}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <CldUploadWidget
                  uploadPreset="video_my"
                  options={videoUploadOptions}
                  onSuccess={(result: any) => {
                    if (result?.info?.secure_url) {
                      form.setValue("videoUrl", result.info.secure_url);
                      // Cloudinary provides duration in the result
                      if (result?.info?.duration) {
                        form.setValue("duration", Math.round(result.info.duration));
                      }
                    }
                  }}
                >
                  {({ open }) => (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        e.preventDefault();
                        open();
                      }}
                      className="w-full"
                    >
                      <Upload className="size-4 ml-2" />
                      رفع فيديو
                    </Button>
                  )}
                </CldUploadWidget>
              )}
              {form.formState.errors.videoUrl && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.videoUrl.message}
                </p>
              )}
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
