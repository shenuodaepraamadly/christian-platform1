"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  AuthField,
  AuthPrimaryButton,
  SigningForm,
  authInputClassName,
} from "@/components/auth/SigningForm";

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (!emailParam) {
      toast.error("البريد الإلكتروني مفقود. يرجى البدء من صفحة نسيت كلمة المرور.");
      router.push("/forgot-password");
      return;
    }
    setEmail(emailParam);
  }, [searchParams, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email) {
      toast.error("البريد الإلكتروني مفقود");
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      // Step 1: Verify the OTP token
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "recovery",
      });

      if (verifyError) {
        toast.error(verifyError.message || "كود التحقق غير صحيح");
        return;
      }

      // Step 2: Update the password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        toast.error(updateError.message || "فشل تحديث كلمة المرور");
        return;
      }

      toast.success("تم تغيير كلمة المرور بنجاح");
      router.push("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "حدث خطأ غير متوقع");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SigningForm
      headTitle="إعادة تعيين كلمة المرور"
      color="cyan"
      glitchTitle="RESET PASSWORD"
      cardTitle="تعيين كلمة مرور جديدة"
      cardSubtitle="أدخل كود التحقق وكلمة المرور الجديدة"
      isLoading={isLoading}
      buttonTitle="تغيير كلمة المرور"
      altText="لم تصلك رسالة؟"
      altLinkHref="/forgot-password"
      altLinkText="إعادة إرسال الكود"
      footerLinks={<a href="/">العودة إلى الصفحة الرئيسية</a>}
      onSubmit={handleSubmit}
    >
      <AuthField label="كود التحقق" htmlFor="reset-code">
        <input
          id="reset-code"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          className={authInputClassName}
          placeholder="كود التحقق (6 أرقام)"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          disabled={isLoading}
          required
          dir="ltr"
          style={{ textAlign: "center", letterSpacing: "0.5em" }}
        />
      </AuthField>

      <AuthField label="كلمة المرور الجديدة" htmlFor="reset-password">
        <input
          id="reset-password"
          type="password"
          autoComplete="new-password"
          className={authInputClassName}
          placeholder="كلمة المرور الجديدة"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          disabled={isLoading}
          required
          dir="ltr"
          style={{ textAlign: "left" }}
        />
      </AuthField>
    </SigningForm>
  );
}
