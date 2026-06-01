"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  AuthField,
  AuthPrimaryButton,
  SigningForm,
  authInputClassName,
} from "@/components/auth/SigningForm";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast.error(error.message || "فشل إرسال كود التحقق");
        return;
      }

      toast.success("تم إرسال كود التحقق إلى بريدك الإلكتروني");
      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "حدث خطأ غير متوقع");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SigningForm
      headTitle="نسيت كلمة المرور"
      color="cyan"
      glitchTitle="FORGOT PASSWORD"
      cardTitle="استعادة كلمة المرور"
      cardSubtitle="أدخل بريدك الإلكتروني لإرسال كود التحقق"
      isLoading={isLoading}
      buttonTitle="إرسال كود التحقق"
      altText="تتذكر كلمة المرور؟"
      altLinkHref="/login"
      altLinkText="تسجيل الدخول"
      footerLinks={<a href="/">العودة إلى الصفحة الرئيسية</a>}
      onSubmit={handleSubmit}
    >
      <AuthField label="البريد الإلكتروني" htmlFor="forgot-email">
        <input
          id="forgot-email"
          type="email"
          autoComplete="email"
          className={authInputClassName}
          placeholder="البريد الإلكتروني"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isLoading}
          required
          dir="ltr"
          style={{ textAlign: "left" }}
        />
      </AuthField>
    </SigningForm>
  );
}
