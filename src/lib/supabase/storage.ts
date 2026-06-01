import type { SupabaseClient } from "@supabase/supabase-js";

export type StorageBucket = "avatars" | "covers" | "thumbnails" | "pdfs";

const BUCKET_ACCEPT: Record<StorageBucket, string> = {
  avatars: "image/*",
  covers: "image/*",
  thumbnails: "image/*",
  pdfs: "application/pdf",
};

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

export async function uploadToStorage(
  supabase: SupabaseClient,
  bucket: StorageBucket,
  file: File,
  folder?: string
): Promise<{ publicUrl: string | null; error: string | null }> {
  const ext = file.name.split(".").pop() ?? "bin";
  const path = `${folder ? `${folder}/` : ""}${crypto.randomUUID()}-${sanitizeFileName(file.name || `file.${ext}`)}`;

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });

  if (uploadError) {
    return { publicUrl: null, error: uploadError.message };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { publicUrl: data.publicUrl, error: null };
}

export function validateFileForBucket(
  file: File,
  bucket: StorageBucket,
  maxBytes: number
): string | null {
  const accept = BUCKET_ACCEPT[bucket];
  if (bucket === "pdfs" && file.type !== "application/pdf") {
    return "يرجى اختيار ملف PDF صالح.";
  }
  if (bucket !== "pdfs" && !file.type.startsWith("image/")) {
    return "يرجى اختيار صورة صالحة.";
  }
  if (file.size > maxBytes) {
    return `حجم الملف يتجاوز الحد المسموح (${Math.round(maxBytes / 1024 / 1024)} ميجابايت).`;
  }
  if (!file.type && accept) {
    return null;
  }
  return null;
}
