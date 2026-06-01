"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { AuthOAuthButtons } from "@/components/auth/AuthOAuthButtons";
import { SignupProgressIndicator } from "@/components/auth/SignupProgressIndicator";
import {
  AuthField,
  AuthPrimaryButton,
  AuthSecondaryButton,
  SigningForm,
  authInputClassName,
} from "@/components/auth/SigningForm";

const TOTAL_STEPS = 2;

const stepVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 48 : -48,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -48 : 48,
    opacity: 0,
  }),
};

export type SignupFormValues = {
  firstName: string;
  fatherName: string;
  email: string;
  password: string;
};

export function getSignupErrorMessage(message: string): string {
  const normalized = message.toLowerCase();

  if (normalized.includes("already registered")) {
    return "هذا البريد الإلكتروني مسجّل مسبقاً. جرّب تسجيل الدخول.";
  }
  if (normalized.includes("password")) {
    return "كلمة السر ضعيفة. استخدم 6 أحرف على الأقل.";
  }
  if (normalized.includes("invalid email")) {
    return "البريد الإلكتروني غير صالح.";
  }
  if (normalized.includes("rate limit")) {
    return "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.";
  }

  return message || "حدث خطأ أثناء إنشاء الحساب. حاول مرة أخرى.";
}

interface SignupMultiStepFormProps {
  onSignUp: (values: SignupFormValues) => Promise<string | null>;
  onOAuth: (provider: "google" | "facebook") => Promise<string | null>;
}

export function SignupMultiStepForm({
  onSignUp,
  onOAuth,
}: SignupMultiStepFormProps) {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "facebook" | null>(
    null
  );

  const isBusy = loading || oauthLoading !== null;

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    formState: { errors },
  } = useForm<SignupFormValues>({
    mode: "onChange",
    defaultValues: {
      firstName: "",
      fatherName: "",
      email: "",
      password: "",
    },
  });

  const firstName = watch("firstName");
  const fatherName = watch("fatherName");
  const email = watch("email");
  const password = watch("password");

  const step1Ready =
    !!firstName?.trim() &&
    !!fatherName?.trim() &&
    !errors.firstName &&
    !errors.fatherName;

  const step2Ready =
    !!email?.trim() &&
    !!password &&
    password.length >= 6 &&
    !errors.email &&
    !errors.password;

  async function goToNextStep() {
    setSubmitError(null);
    const valid = await trigger(["firstName", "fatherName"]);
    if (!valid) return;
    setDirection(1);
    setStep(2);
  }

  function goToPreviousStep() {
    setSubmitError(null);
    setDirection(-1);
    setStep(1);
  }

  function onFormSubmit(event: FormEvent<HTMLFormElement>) {
    if (step === 1) {
      event.preventDefault();
      void goToNextStep();
      return;
    }
    void handleSubmit(onSubmit)(event);
  }

  async function onSubmit(values: SignupFormValues) {
    setSubmitError(null);
    setLoading(true);

    try {
      const message = await onSignUp({
        firstName: values.firstName.trim(),
        fatherName: values.fatherName.trim(),
        email: values.email.trim(),
        password: values.password,
      });

      if (message) {
        setSubmitError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "facebook") {
    setSubmitError(null);
    setOauthLoading(provider);

    const message = await onOAuth(provider);
    if (message) {
      setSubmitError(message);
      setOauthLoading(null);
    }
  }

  const stepTitles: Record<number, string> = {
    1: "البيانات الشخصية",
    2: "بيانات الحساب",
  };

  return (
    <SigningForm
      headTitle="انضم إلى عالمنا"
      color="cyan"
      glitchTitle="JOIN FUTURE"
      cardTitle="Create an Account"
      cardSubtitle="أنشئ حسابك داخل منصة أڤا هيرمينا"
      error={submitError}
      isLoading={loading}
      isBusy={isBusy}
      hideSubmitButton
      progressSlot={
        <SignupProgressIndicator currentStep={step} totalSteps={TOTAL_STEPS} />
      }
      altText="لديك حساب بالفعل؟"
      altLinkHref="/login"
      altLinkText="تسجيل الدخول"
      formActions={
        <div className="space-y-3">
          {step === 1 ? (
            <AuthPrimaryButton
              type="button"
              disabled={!step1Ready || isBusy}
              onClick={goToNextStep}
            >
              التالي
            </AuthPrimaryButton>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
              <AuthPrimaryButton
                type="submit"
                disabled={!step2Ready || isBusy}
                isLoading={loading}
                className="sm:flex-1"
              >
                إنشاء الحساب
              </AuthPrimaryButton>
              <AuthSecondaryButton
                type="button"
                disabled={isBusy}
                onClick={goToPreviousStep}
                className="sm:flex-1"
              >
                رجوع
              </AuthSecondaryButton>
            </div>
          )}
        </div>
      }
      afterForm={
        <AuthOAuthButtons
          mode="signup"
          isBusy={isBusy}
          oauthLoading={oauthLoading}
          onOAuth={handleOAuth}
        />
      }
      footerLinks={<Link href="/">العودة إلى الصفحة الرئيسية</Link>}
      onSubmit={onFormSubmit}
    >
      <p className="mb-4 text-center text-sm font-medium text-auth-primary/90">
        {stepTitles[step]}
      </p>

      <div className="relative min-h-[168px] overflow-hidden">
        <AnimatePresence mode="wait" custom={direction}>
          {step === 1 ? (
            <motion.div
              key="step-1"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-1"
            >
              <AuthField label="اسم" htmlFor="signup-first-name">
                <input
                  id="signup-first-name"
                  type="text"
                  autoComplete="given-name"
                  className={authInputClassName}
                  placeholder="اسم"
                  disabled={isBusy}
                  aria-invalid={!!errors.firstName}
                  {...register("firstName", {
                    required: "يرجى إدخال الاسم",
                    minLength: {
                      value: 2,
                      message: "الاسم يجب أن يكون حرفين على الأقل",
                    },
                    validate: (v) =>
                      v.trim().length > 0 || "يرجى إدخال الاسم",
                  })}
                />
                {errors.firstName ? (
                  <p className="mt-1 text-right text-xs text-[#ffb3e0]">
                    {errors.firstName.message}
                  </p>
                ) : null}
              </AuthField>

              <AuthField label="اسم الاب" htmlFor="signup-father-name">
                <input
                  id="signup-father-name"
                  type="text"
                  autoComplete="additional-name"
                  className={authInputClassName}
                  placeholder="اسم الاب"
                  disabled={isBusy}
                  aria-invalid={!!errors.fatherName}
                  {...register("fatherName", {
                    required: "يرجى إدخال اسم الأب",
                    minLength: {
                      value: 2,
                      message: "اسم الأب يجب أن يكون حرفين على الأقل",
                    },
                    validate: (v) =>
                      v.trim().length > 0 || "يرجى إدخال اسم الأب",
                  })}
                />
                {errors.fatherName ? (
                  <p className="mt-1 text-right text-xs text-[#ffb3e0]">
                    {errors.fatherName.message}
                  </p>
                ) : null}
              </AuthField>
            </motion.div>
          ) : (
            <motion.div
              key="step-2"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-1"
            >
              <AuthField label="البريد الإلكتروني" htmlFor="signup-email">
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  className={authInputClassName}
                  placeholder="البريد الإلكتروني"
                  disabled={isBusy}
                  dir="ltr"
                  style={{ textAlign: "left" }}
                  aria-invalid={!!errors.email}
                  {...register("email", {
                    required: "يرجى إدخال البريد الإلكتروني",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "البريد الإلكتروني غير صالح",
                    },
                  })}
                />
                {errors.email ? (
                  <p className="mt-1 text-right text-xs text-[#ffb3e0]">
                    {errors.email.message}
                  </p>
                ) : null}
              </AuthField>

              <AuthField label="كلمة السر" htmlFor="signup-password">
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  className={authInputClassName}
                  placeholder="كلمة السر (6 أحرف+)"
                  disabled={isBusy}
                  dir="ltr"
                  style={{ textAlign: "left" }}
                  aria-invalid={!!errors.password}
                  {...register("password", {
                    required: "يرجى إدخال كلمة السر",
                    minLength: {
                      value: 6,
                      message: "كلمة السر يجب أن تكون 6 أحرف على الأقل",
                    },
                  })}
                />
                {errors.password ? (
                  <p className="mt-1 text-right text-xs text-[#ffb3e0]">
                    {errors.password.message}
                  </p>
                ) : null}
              </AuthField>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SigningForm>
  );
}
