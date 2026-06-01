"use client";

import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { AuthParallaxBackground } from "./AuthParallaxBackground";
import { SigningFormHead, type SigningFormColor } from "./SigningFormHead";

interface SigningFormProps {
  headTitle: string;
  headIcon?: string;
  color?: SigningFormColor;
  toSpin?: boolean;
  glitchTitle?: string;
  cardTitle: string;
  cardSubtitle: string;
  description?: ReactNode;
  error?: string | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  isLoading?: boolean;
  isBusy?: boolean;
  /** Default submit label; omit when using `formActions` */
  buttonTitle?: string;
  children: ReactNode;
  afterForm?: ReactNode;
  altText?: string;
  altLinkHref?: string;
  altLinkText?: string;
  footerLinks?: ReactNode;
  className?: string;
  /** Animated progress / step counter above fields */
  progressSlot?: ReactNode;
  /** Replaces the default submit button (multi-step flows) */
  formActions?: ReactNode;
  hideSubmitButton?: boolean;
}

export function SigningForm({
  headTitle,
  headIcon,
  color = "cyan",
  toSpin = false,
  glitchTitle,
  cardTitle,
  cardSubtitle,
  description,
  error,
  onSubmit,
  isLoading = false,
  isBusy = false,
  buttonTitle,
  children,
  afterForm,
  altText,
  altLinkHref,
  altLinkText,
  footerLinks,
  className,
  progressSlot,
  formActions,
  hideSubmitButton = false,
}: SigningFormProps) {
  const busy = isBusy || isLoading;
  const showDefaultSubmit = !hideSubmitButton && !formActions;

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void Promise.resolve(onSubmit(event));
  }

  return (
    <main
      dir="rtl"
      className={cn(
        "relative flex min-h-screen items-center justify-center overflow-x-hidden p-4 text-white",
        "bg-[length:400%_400%] bg-gradient-to-br from-auth-dark via-[#0a192f] via-[#112240] to-auth-primary",
        "animate-auth-gradient",
        className
      )}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.04]"
        style={{
          backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.4'/%3E%3C/svg%3E\")",
        }}
        aria-hidden
      />
      <AuthParallaxBackground />

      <section className="relative z-10 mx-auto w-full max-w-md space-y-6 py-10">
        <div className="text-center">
          {glitchTitle ? (
            <h1
              className="animate-auth-glitch text-2xl font-bold uppercase sm:text-3xl"
              style={{
                textShadow:
                  "0.04em 0 0 #ff00c1, -0.02em -0.04em 0 #00f2ff",
              }}
              data-text={glitchTitle}
            >
              {headTitle}
            </h1>
          ) : (
            <SigningFormHead
              title={headTitle}
              icon={headIcon}
              color={color}
              toSpin={toSpin}
              className="justify-center"
            />
          )}
        </div>

        <div className="relative z-[99] mx-auto w-full max-w-[340px] sm:max-w-[380px] rounded-[35px] border border-auth-primary/20 bg-white/[0.07] p-6 shadow-[0_0_40px_rgba(0,242,255,0.15)] backdrop-blur-xl sm:p-8">
          <h2 className="mb-2 text-center text-xl font-semibold tracking-wide">
            {cardTitle}
          </h2>
          <p className="mb-5 text-center text-sm text-[#ccc]">{cardSubtitle}</p>

          {description ? (
            <p className="mb-4 text-center text-sm text-white/70">{description}</p>
          ) : null}

          {altText && altLinkHref && altLinkText ? (
            <p className="mb-4 text-center text-sm text-white/60">
              {altText}{" "}
              <Link
                href={altLinkHref}
                className="font-medium text-cyan-400 transition hover:text-auth-primary"
              >
                {altLinkText}
              </Link>
            </p>
          ) : null}

          {error ? (
            <div
              role="alert"
              aria-live="assertive"
              className="mb-4 rounded-[10px] border border-red-400/60 bg-red-950/50 px-3 py-2.5 text-center text-sm font-medium text-red-200"
            >
              {error}
            </div>
          ) : null}

          {progressSlot}

          <form onSubmit={handleFormSubmit} noValidate className="space-y-6">
            <div className="space-y-1">{children}</div>

            {formActions}

            {showDefaultSubmit ? (
              <AuthPrimaryButton
                type="submit"
                disabled={busy}
                isLoading={isLoading}
                aria-busy={isLoading}
              >
                {buttonTitle ?? "إرسال"}
              </AuthPrimaryButton>
            ) : null}
          </form>

          {afterForm}

          {footerLinks ? (
            <div className="mt-4 space-y-1 text-center text-xs text-[#aaa] [&_a]:transition [&_a:hover]:text-auth-primary">
              {footerLinks}
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}

export function AuthField({
  label,
  htmlFor,
  children,
  labelSlot,
}: {
  label?: string;
  htmlFor: string;
  children: ReactNode;
  labelSlot?: ReactNode;
}) {
  return (
    <div className="mb-1">
      {labelSlot ? (
        <div className="mb-1.5 flex justify-between items-center">
          {labelSlot}
        </div>
      ) : label ? (
        <label
          htmlFor={htmlFor}
          className="mb-1.5 block text-right text-sm text-white/85"
        >
          {label}
        </label>
      ) : null}
      {children}
    </div>
  );
}

export const authInputClassName =
  "w-full rounded-[10px] border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none transition placeholder:text-white/45 focus:border-auth-primary focus:shadow-[0_0_12px_rgba(0,242,255,0.25)] disabled:cursor-not-allowed disabled:opacity-60";

const authButtonBase =
  "group relative flex w-full items-center justify-center overflow-hidden rounded-[10px] border-2 px-3 py-3 text-sm font-bold transition duration-300 disabled:cursor-not-allowed disabled:opacity-55";

export function AuthPrimaryButton({
  children,
  disabled,
  isLoading,
  type = "button",
  onClick,
  className,
}: {
  children: ReactNode;
  disabled?: boolean;
  isLoading?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={Boolean(disabled) || isLoading}
      onClick={onClick}
      aria-busy={isLoading}
      className={cn(
        authButtonBase,
        "border-auth-primary bg-transparent text-auth-primary hover:bg-auth-primary hover:text-auth-dark hover:shadow-[0_0_25px_#00f2ff]",
        className
      )}
    >
      <span className="pointer-events-none absolute inset-y-0 left-[-100%] w-full bg-gradient-to-r from-transparent via-auth-primary/40 to-transparent transition-[left] duration-500 group-hover:left-[100%]" />
      {isLoading ? "جاري التحميل..." : children}
    </button>
  );
}

export function AuthSecondaryButton({
  children,
  disabled,
  type = "button",
  onClick,
  className,
}: {
  children: ReactNode;
  disabled?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        authButtonBase,
        "border-white/25 bg-white/5 text-white/90 hover:border-auth-primary/50 hover:bg-white/10 hover:text-auth-primary hover:shadow-[0_0_18px_rgba(0,242,255,0.2)]",
        className
      )}
    >
      {children}
    </button>
  );
}
