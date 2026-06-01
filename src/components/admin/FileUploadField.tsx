"use client";

import { useRef } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FileUploadFieldProps = {
  label: string;
  accept?: string;
  currentUrl?: string;
  onFileSelect: (file: File | null) => void;
  urlValue?: string;
  onUrlChange?: (url: string) => void;
  urlPlaceholder?: string;
};

export function FileUploadField({
  label,
  accept,
  currentUrl,
  onFileSelect,
  urlValue,
  onUrlChange,
  urlPlaceholder = "أو ألصق رابطاً مباشراً",
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {currentUrl ? (
        <div className="overflow-hidden rounded-lg border bg-muted/30 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentUrl}
            alt=""
            className="mx-auto max-h-32 object-contain"
          />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="size-4" />
          رفع ملف
        </Button>
        {onUrlChange ? (
          <Input
            className="min-w-[200px] flex-1"
            placeholder={urlPlaceholder}
            value={urlValue ?? ""}
            onChange={(e) => onUrlChange(e.target.value)}
          />
        ) : null}
      </div>
    </div>
  );
}
