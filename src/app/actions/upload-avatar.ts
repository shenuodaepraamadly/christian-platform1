"use server";

import { createClient } from "@/utils/supabase/server";
import { fileTypeFromBuffer } from "file-type";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";
import { v2 as cloudinary } from "cloudinary";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const AVATAR_SIZE = 500; // 500x500 pixels

export async function uploadAvatar(formData: FormData) {
  try {
    const supabase = await createClient();
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { success: false, error: "يجب تسجيل الدخول لتحديث الصورة الشخصية." };
    }

    // Get file from form data
    const file = formData.get("file") as File;
    if (!file) {
      return { success: false, error: "لم يتم تحديد ملف." };
    }

    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // LAYER 1: Size validation (DoS prevention)
    if (buffer.length > MAX_FILE_SIZE) {
      return { success: false, error: "حجم الملف يتجاوز 5 ميجابايت." };
    }

    // LAYER 2: Magic Bytes validation (verify true MIME type)
    const fileType = await fileTypeFromBuffer(buffer);
    if (!fileType || !ALLOWED_MIME_TYPES.includes(fileType.mime)) {
      return { success: false, error: "نوع الملف غير مدعوم. يرجى استخدام JPG، PNG، أو WebP." };
    }

    // LAYER 3: Image Bomb protection & Re-encoding
    // Resize to exactly 500x500, convert to WebP, strip all metadata/EXIF
    const sanitizedBuffer = await sharp(buffer)
      .resize(AVATAR_SIZE, AVATAR_SIZE, {
        fit: "cover",
        position: "center",
      })
      .webp({ quality: 90 })
      .toBuffer();

    // LAYER 4: UUID naming
    const uuid = uuidv4();

    // LAYER 5: Cloudinary upload
    const uploadResult = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "ava-hermina/avatars",
          public_id: uuid,
          resource_type: "image",
          format: "webp",
        },
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
      uploadStream.end(sanitizedBuffer);
    });

    if (!uploadResult || !uploadResult.secure_url) {
      console.error("CLOUDINARY_UPLOAD_ERROR:", uploadResult);
      return { success: false, error: "فشل رفع الصورة. يرجى المحاولة مرة أخرى." };
    }

    const avatarUrl = uploadResult.secure_url;

    // LAYER 6: DB Update
    const { error: updateError } = await supabase
      .from("users")
      .update({ avatar_url: avatarUrl })
      .eq("id", user.id);

    if (updateError) {
      console.error("AVATAR_DB_UPDATE_ERROR:", updateError);
      return { success: false, error: "فشل تحديث الصورة في قاعدة البيانات." };
    }

    return { success: true, avatarUrl };
  } catch (error) {
    console.error("AVATAR_UPLOAD_UNEXPECTED_ERROR:", error);
    return { success: false, error: "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى." };
  }
}
