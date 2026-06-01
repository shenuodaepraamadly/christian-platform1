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
import { Textarea } from "@/components/ui/textarea";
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
import { BOOK_CATEGORIES } from "@/lib/constants";
import { deleteBookAction, upsertBookAction } from "@/app/actions/content-actions";
import {
  DELETE_DB_TOAST,
  throwIfDbError,
  toastDbPromise,
} from "@/lib/admin/db-toast";
import { createClient } from "@/lib/supabase/client";
import { uploadToStorage, validateFileForBucket } from "@/lib/supabase/storage";

const schema = z.object({
  title: z.string().min(2),
  author: z.string().min(1),
  description: z.string().optional(),
  category: z.string().min(1),
  coverImageUrl: z.string().optional(),
  pdfUrl: z.string().optional(),
  fatherId: z.string().optional(),
  isPublished: z.boolean(),
  pages: z.number().optional(),
});

export type BookAdminRow = {
  id: string;
  title: string;
  author: string | null;
  category: string | null;
  is_published: boolean | null;
  cover_image_url: string | null;
};

type FatherOption = { id: string; name: string };

const SAVE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من أنك تريد حفظ هذه التعديلات في قاعدة البيانات؟";

const DELETE_CONFIRM_DESCRIPTION =
  "هل أنت متأكد من حذف هذا الكتاب من قاعدة البيانات؟ لا يمكن التراجع عن هذا الإجراء.";

export function BooksManager({
  books,
  fathers,
}: {
  books: BookAdminRow[];
  fathers: FatherOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BookAdminRow | null>(null);
  const [pending, startTransition] = useTransition();
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const pendingValuesRef = useRef<z.infer<typeof schema> | null>(null);

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      author: "",
      description: "",
      category: "spiritual",
      coverImageUrl: "",
      pdfUrl: "",
      fatherId: "",
      isPublished: false,
    },
  });

  async function loadFullBook(id: string) {
    const supabase = createClient();
    const { data } = await supabase
      .from("books")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return data;
  }

  async function openEdit(row: BookAdminRow) {
    const full = await loadFullBook(row.id);
    setEditing(row);
    setCoverFile(null);
    setPdfFile(null);
    form.reset({
      title: full?.title ?? row.title,
      author: full?.author ?? "",
      description: full?.description ?? "",
      category: full?.category ?? "spiritual",
      coverImageUrl: full?.cover_image_url ?? "",
      pdfUrl: full?.pdf_url ?? "",
      fatherId: full?.father_id ?? "",
      isPublished: full?.is_published ?? false,
      pages: full?.pages ?? undefined,
    });
    setOpen(true);
  }

  function openCreate() {
    setEditing(null);
    setCoverFile(null);
    setPdfFile(null);
    form.reset({
      title: "",
      author: "",
      description: "",
      category: "spiritual",
      coverImageUrl: "",
      pdfUrl: "",
      fatherId: "",
      isPublished: false,
    });
    setOpen(true);
  }

  async function resolveUrls(cover: string, pdf: string) {
    let coverImageUrl = cover;
    let pdfUrl = pdf;
    const supabase = createClient();

    if (coverFile) {
      const v = validateFileForBucket(coverFile, "covers", 10 * 1024 * 1024);
      if (v) throw new Error(v);
      const up = await uploadToStorage(supabase, "covers", coverFile, "books");
      if (up.error) throw new Error(up.error);
      coverImageUrl = up.publicUrl ?? cover;
    }

    if (pdfFile) {
      const v = validateFileForBucket(pdfFile, "pdfs", 50 * 1024 * 1024);
      if (v) throw new Error(v);
      const up = await uploadToStorage(supabase, "pdfs", pdfFile, "books");
      if (up.error) throw new Error(up.error);
      pdfUrl = up.publicUrl ?? pdf;
    }

    return { coverImageUrl, pdfUrl };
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
        const urls = await resolveUrls(
          values.coverImageUrl ?? "",
          values.pdfUrl ?? ""
        );
        const result = await upsertBookAction({
          id: editing?.id,
          title: values.title,
          author: values.author,
          description: values.description ?? "",
          category: values.category,
          coverImageUrl: urls.coverImageUrl,
          pdfUrl: urls.pdfUrl,
          fatherId: values.fatherId || null,
          isPublished: values.isPublished,
          pages: values.pages,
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
        const result = await deleteBookAction(id);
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
          إضافة كتاب
        </Button>
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>العنوان</TableHead>
              <TableHead>المؤلف</TableHead>
              <TableHead>التصنيف</TableHead>
              <TableHead>النشر</TableHead>
              <TableHead>إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {books.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row?.title || 'Unknown Title'}</TableCell>
                <TableCell>{row.author ?? "—"}</TableCell>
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
            <DialogTitle>{editing ? "تعديل كتاب" : "إضافة كتاب"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(requestSave)} className="space-y-4">
            <div className="space-y-2">
              <Label>العنوان</Label>
              <Input {...form.register("title")} />
            </div>
            <div className="space-y-2">
              <Label>المؤلف</Label>
              <Input {...form.register("author")} />
            </div>
            <div className="space-y-2">
              <Label>الوصف</Label>
              <Textarea rows={3} {...form.register("description")} />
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
                      {BOOK_CATEGORIES.map((c) => (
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
                      <SelectValue placeholder="اختياري" />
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
              label="غلاف الكتاب"
              accept="image/*"
              currentUrl={form.watch("coverImageUrl") || undefined}
              urlValue={form.watch("coverImageUrl")}
              onUrlChange={(v) => form.setValue("coverImageUrl", v)}
              onFileSelect={setCoverFile}
            />
            <div className="space-y-2">
              <Label>ملف PDF</Label>
              <input
                type="file"
                accept="application/pdf"
                className="block w-full text-sm"
                onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)}
              />
              <Input
                dir="ltr"
                placeholder="رابط PDF"
                {...form.register("pdfUrl")}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>نشر الكتاب</Label>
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
