"use client";

import { useState, useRef } from "react";
import Cropper from "react-easy-crop";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Camera, X, Upload } from "lucide-react";
import { uploadAvatar } from "@/app/actions/upload-avatar";
import type { Area } from "react-easy-crop";

interface AvatarUploaderProps {
  currentAvatar?: string | null;
  onAvatarUpdate?: (avatarUrl: string) => void;
  optional?: boolean;
}

export function AvatarUploader({ currentAvatar, onAvatarUpdate, optional = false }: AvatarUploaderProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation: Size
    if (file.size > MAX_FILE_SIZE) {
      toast.error("حجم الملف يتجاوز 5 ميجابايت");
      return;
    }

    // Client-side validation: Type
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("نوع الملف غير مدعوم. يرجى استخدام JPG، PNG، أو WebP");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(reader.result as string);
      setShowCropper(true);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = (croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const createCroppedImage = async (): Promise<Blob | null> => {
    if (!imageSrc || !croppedAreaPixels) return null;

    const image = new Image();
    image.src = imageSrc;

    return new Promise((resolve) => {
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          resolve(null);
          return;
        }

        canvas.width = croppedAreaPixels.width;
        canvas.height = croppedAreaPixels.height;

        ctx.drawImage(
          image,
          croppedAreaPixels.x,
          croppedAreaPixels.y,
          croppedAreaPixels.width,
          croppedAreaPixels.height,
          0,
          0,
          croppedAreaPixels.width,
          croppedAreaPixels.height
        );

        canvas.toBlob((blob) => {
          resolve(blob);
        }, "image/webp", 0.9);
      };
    });
  };

  const handleUpload = async () => {
    if (!croppedAreaPixels) return;

    setIsUploading(true);
    try {
      const croppedBlob = await createCroppedImage();
      if (!croppedBlob) {
        toast.error("فشل معالجة الصورة");
        return;
      }

      const formData = new FormData();
      formData.append("file", croppedBlob, "avatar.webp");

      const result = await uploadAvatar(formData);

      if (result.success) {
        toast.success("تم تحديث الصورة الشخصية بنجاح");
        setImageSrc(null);
        setShowCropper(false);
        if (result.avatarUrl && onAvatarUpdate) {
          onAvatarUpdate(result.avatarUrl);
        }
      } else {
        toast.error(result.error || "فشل رفع الصورة");
      }
    } catch (error) {
      console.error("Avatar upload error:", error);
      toast.error("حدث خطأ غير متوقع");
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancel = () => {
    setImageSrc(null);
    setShowCropper(false);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (showCropper && imageSrc) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="relative aspect-square w-full bg-muted rounded-lg overflow-hidden">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={handleCropComplete}
                showGrid={false}
                style={{ containerStyle: { width: "100%", height: "100%" } }}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">التقريب</label>
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleUpload}
                disabled={isUploading}
                className="flex-1"
              >
                {isUploading ? "جاري الرفع..." : "حفظ"}
              </Button>
              <Button
                onClick={handleCancel}
                variant="outline"
                disabled={isUploading}
              >
                إلغاء
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">
              {optional ? "صورة شخصية (اختياري)" : "صورة شخصية"}
            </h3>
            {currentAvatar && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setImageSrc(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          
          <div className="flex flex-col items-center gap-4">
            <div className="relative size-32 rounded-full overflow-hidden bg-muted ring-4 ring-primary/10">
              {currentAvatar ? (
                <img
                  src={currentAvatar}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <Camera className="h-8 w-8" />
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                {currentAvatar ? "تغيير الصورة" : "رفع صورة"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>
            
            <p className="text-xs text-muted-foreground text-center">
              JPG، PNG، أو WebP • الحد الأقصى 5 ميجابايت
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
