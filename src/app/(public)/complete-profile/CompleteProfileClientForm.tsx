"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateProfileName } from "@/app/actions/update-profile";
import {
  AuthField,
  AuthPrimaryButton,
  SigningForm,
  authInputClassName,
} from "@/components/auth/SigningForm";

export default function CompleteProfileClientForm() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!firstName.trim() || !fatherName.trim()) {
      toast.error("يرجى إدخال الاسم الأول واسم الأب");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await updateProfileName(firstName, fatherName);
      
      if (result.success) {
        toast.success("تم تحديث الملف الشخصي بنجاح");
        router.push("/home");
      } else {
        toast.error(result.error || "فشل تحديث الملف الشخصي");
      }
    } catch (error) {
      console.error("Profile completion error:", error);
      toast.error("حدث خطأ غير متوقع");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SigningForm
      headTitle="أكمل ملفك الشخصي"
      color="cyan"
      glitchTitle="COMPLETE PROFILE"
      cardTitle="Complete Your Profile"
      cardSubtitle="يرجى إدخال معلوماتك الأساسية للمتابعة"
      error={null}
      isLoading={isSubmitting}
      isBusy={isSubmitting}
      buttonTitle="تأكيد وإكمال التسجيل"
      onSubmit={handleSubmit}
    >
      <AuthField label="الاسم الأول" htmlFor="firstName">
        <input
          id="firstName"
          type="text"
          autoComplete="given-name"
          className={authInputClassName}
          placeholder="أدخل اسمك الأول"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          disabled={isSubmitting}
          required
          dir="rtl"
        />
      </AuthField>

      <AuthField label="اسم الأب" htmlFor="fatherName">
        <input
          id="fatherName"
          type="text"
          autoComplete="additional-name"
          className={authInputClassName}
          placeholder="أدخل اسم الأب"
          value={fatherName}
          onChange={(e) => setFatherName(e.target.value)}
          disabled={isSubmitting}
          required
          dir="rtl"
        />
      </AuthField>

      <div className="mt-6 pt-6 border-t border-white/10">
        <p className="text-center text-sm text-white/60 mb-4">
          يمكنك إضافة صورة شخصية لاحقاً من صفحة الملف الشخصي
        </p>
      </div>
    </SigningForm>
  );
}
