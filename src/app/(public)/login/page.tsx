"use client";

import { useState } from "react";
import Link from "next/link";
import { loginAction } from "@/app/(public)/login/actions";
import { createClient } from "@/lib/supabase/client";
import { AuthOAuthButtons } from "@/components/auth/AuthOAuthButtons";
import {
  AuthField,
  AuthPrimaryButton,
  SigningForm,
  authInputClassName,
} from "@/components/auth/SigningForm";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "facebook" | null>(
    null
  );

  const isBusy = isLoading || oauthLoading !== null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result = await loginAction(email, password);
      if (result?.error) {
        setError(result.error);
      }
    } catch {
      // redirect() from loginAction throws on success
    } finally {
      setIsLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "facebook") {
    setError(null);
    setOauthLoading(provider);

    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (oauthError) {
        setError(oauthError.message || "تعذّر بدء تسجيل الدخول.");
        setOauthLoading(null);
      }
    } catch {
      setError("حدث خطأ أثناء محاولة تسجيل الدخول.");
      setOauthLoading(null);
    }
  }

  return (
    <SigningForm
      headTitle="تسجيل الدخول"
      color="cyan"
      glitchTitle="LOGIN"
      cardTitle="Welcome Back"
      cardSubtitle="سجّل الدخول إلى منصة أڤا هيرمينا"
      error={error}
      isLoading={isLoading}
      isBusy={isBusy}
      buttonTitle="تسجيل الدخول"
      altText="ليس لديك حساب؟"
      altLinkHref="/signup"
      altLinkText="إنشاء حساب"
      footerLinks={<Link href="/">العودة إلى الصفحة الرئيسية</Link>}
      onSubmit={handleSubmit}
      afterForm={
        <AuthOAuthButtons
          mode="login"
          isBusy={isBusy}
          oauthLoading={oauthLoading}
          onOAuth={handleOAuth}
        />
      }
    >
      <AuthField label="البريد الإلكتروني" htmlFor="login-email">
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          className={authInputClassName}
          placeholder="البريد الإلكتروني"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isBusy}
          required
          dir="ltr"
          style={{ textAlign: "left" }}
        />
      </AuthField>

      <AuthField htmlFor="login-password" labelSlot={
        <>
          <label htmlFor="login-password" className="text-sm text-white/85">
            كلمة المرور
          </label>
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-white/60 hover:text-auth-primary hover:underline transition-colors"
          >
            نسيت كلمة المرور؟
          </Link>
        </>
      }>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          className={authInputClassName}
          placeholder="كلمة المرور"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isBusy}
          required
          dir="ltr"
          style={{ textAlign: "left" }}
        />
      </AuthField>
    </SigningForm>
  );
}
