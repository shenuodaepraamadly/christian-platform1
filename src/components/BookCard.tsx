import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { PLACEHOLDER_COVER } from "@/lib/constants";

export type BookCardProps = {
  id: string;
  title: string;
  author: string;
  description: string;
  cover?: string;
  className?: string;
  variant?: "grid" | "scroll";
};

export default function BookCard({
  id,
  title,
  author,
  description,
  cover = PLACEHOLDER_COVER,
  className,
  variant = "grid",
}: BookCardProps) {
  return (
    <Link
      href={`/books/${id}`}
      className={cn(
        "group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl",
        variant === "scroll" && "shrink-0 w-40 sm:w-44",
        className
      )}
    >
      <article
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-xl bg-card/50 backdrop-blur-sm border border-border shadow-md ring-1 ring-border transition-all duration-300 hover:-translate-y-1 hover:bg-card/70 hover:shadow-xl",
          variant === "grid" && "sm:flex-row sm:items-stretch"
        )}
      >
        <div
          className={cn(
            "relative shrink-0 overflow-hidden bg-muted",
            variant === "scroll"
              ? "aspect-[2/3] w-full"
              : "aspect-[2/3] w-full sm:aspect-auto sm:w-32 sm:min-h-[180px]"
          )}
        >
          <Image
            src={cover}
            alt={title}
            fill
            sizes={variant === "scroll" ? "176px" : "128px"}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="flex flex-1 flex-col gap-1 p-4 text-right">
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-foreground sm:text-base">
            {title}
          </h3>
          <p className="text-xs font-medium text-primary">{author}</p>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </article>
    </Link>
  );
}
