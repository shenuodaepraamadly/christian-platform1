"use client";

import { motion } from "framer-motion";

interface SignupProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function SignupProgressIndicator({
  currentStep,
  totalSteps,
}: SignupProgressIndicatorProps) {
  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="mb-6 space-y-3" aria-live="polite">
      <div className="flex items-center justify-between text-xs text-white/70">
        <span className="font-medium text-auth-primary">
          الخطوة {currentStep} من {totalSteps}
        </span>
        <span className="tabular-nums">{Math.round(progress)}%</span>
      </div>

      <div
        className="relative h-1.5 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuenow={currentStep}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-label={`التقدم: الخطوة ${currentStep} من ${totalSteps}`}
      >
        <motion.div
          className="absolute inset-y-0 right-0 rounded-full bg-gradient-to-l from-auth-primary via-cyan-300 to-auth-primary shadow-[0_0_12px_rgba(0,242,255,0.6)]"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>

      <div className="flex justify-between gap-2 text-[11px] text-white/45">
        <span
          className={
            currentStep >= 1 ? "font-medium text-auth-primary/90" : undefined
          }
        >
          البيانات الشخصية
        </span>
        <span
          className={
            currentStep >= 2 ? "font-medium text-auth-primary/90" : undefined
          }
        >
          بيانات الحساب
        </span>
      </div>
    </div>
  );
}
