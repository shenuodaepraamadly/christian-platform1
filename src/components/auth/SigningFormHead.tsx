import { cn } from "@/lib/utils";

export type SigningFormColor =
  | "teal"
  | "cyan"
  | "rose"
  | "yellow"
  | "purple"
  | "emerald"
  | "blue"
  | "sky"
  | "indigo"
  | "violet";

const accentColorClasses: Record<SigningFormColor, string> = {
  teal: "text-teal-600 dark:text-teal-400",
  cyan: "text-cyan-400",
  rose: "text-rose-600 dark:text-rose-400",
  yellow: "text-yellow-700 dark:text-yellow-400",
  purple: "text-purple-700 dark:text-purple-400",
  emerald: "text-emerald-600 dark:text-emerald-400",
  blue: "text-blue-700 dark:text-blue-400",
  sky: "text-sky-700 dark:text-sky-400",
  indigo: "text-indigo-700 dark:text-indigo-400",
  violet: "text-violet-700 dark:text-violet-400",
};

interface SigningFormHeadProps {
  title: string;
  icon?: string;
  color?: SigningFormColor;
  toSpin?: boolean;
  className?: string;
}

export function SigningFormHead({
  title,
  icon,
  color = "cyan",
  toSpin = false,
  className,
}: SigningFormHeadProps) {
  const words = title.trim().split(/\s+/);
  const first = words[0] ?? "";
  const rest = words.slice(1).join(" ");

  return (
    <div
      className={cn(
        "relative flex flex-row-reverse items-center justify-center gap-1 text-center text-2xl font-bold sm:text-3xl",
        className
      )}
    >
      <span className="text-white">{first}</span>
      {rest ? (
        <span className={accentColorClasses[color]}>{rest}</span>
      ) : null}
      {icon ? (
        <span
          className={cn(
            "absolute -right-2 flex h-8 w-8 translate-x-full items-center justify-center",
            toSpin && "animate-spin"
          )}
        >
          <img src={icon} alt="" className="h-8 w-8 object-contain" aria-hidden />
        </span>
      ) : null}
    </div>
  );
}
