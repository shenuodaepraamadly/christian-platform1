import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import {
  COMING_SOON_MESSAGE,
  LOADING_MESSAGE,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

export function LoadingState({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-20 text-center",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="mb-4 size-10 animate-spin text-primary" />
      <p className="text-base font-medium text-muted-foreground">
        {LOADING_MESSAGE}
      </p>
    </div>
  );
}

export function ErrorState({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center",
        className
      )}
      role="alert"
    >
      <p className="text-sm font-medium text-destructive">{message}</p>
    </div>
  );
}

export function ComingSoonState({
  className,
  icon,
}: {
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center",
        className
      )}
    >
      {icon ? (
        <span className="mb-4 text-muted-foreground/40">{icon}</span>
      ) : null}
      <span className="inline-flex rounded-full bg-primary/10 px-4 py-1.5 text-sm font-semibold text-primary">
        {COMING_SOON_MESSAGE}
      </span>
    </div>
  );
}
