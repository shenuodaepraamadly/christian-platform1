"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  SignupMultiStepForm,
  getSignupErrorMessage,
  type SignupFormValues,
} from "@/components/auth/SignupMultiStepForm";

export default function SignupPage() {
  const router = useRouter();

  async function handleSignUp(values: SignupFormValues): Promise<string | null> {
    const supabase = createClient();

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          name: `${values.firstName} ${values.fatherName}`,
        },
      },
    });

    if (signUpError) {
      console.error("SUPABASE SIGNUP FATAL ERROR:", {
        message: signUpError.message,
        status: signUpError.status,
        name: signUpError.name,
      });
      // Return the exact message to the frontend for debugging
      return signUpError.message;
    }

    router.push("/login");
    router.refresh();
    return null;
  }

  async function handleOAuth(
    provider: "google" | "facebook"
  ): Promise<string | null> {
    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (oauthError) {
      return (
        oauthError.message || "تعذّر بدء التسجيل عبر الشبكة الاجتماعية."
      );
    }

    return null;
  }

  return (
    <SignupMultiStepForm onSignUp={handleSignUp} onOAuth={handleOAuth} />
  );
}
