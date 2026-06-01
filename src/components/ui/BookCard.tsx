import Image from "next/image";
import { cn } from "@/lib/utils";

export type BookCardProps = {
  title: string;
  author: string;
  cover: string;
  className?: string;
};

export function BookCard({ title, author, cover, className }: BookCardProps) {
  return (
    <article
      className={cn(
        "group flex w-36 shrink-0 flex-col overflow-hidden rounded-xl bg-card/50 backdrop-blur-sm border border-border shadow-md ring-1 ring-border transition-all duration-300 hover:-translate-y-1 hover:bg-card/70 hover:shadow-xl sm:w-40",
        className
      )}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-muted">
        <Image
          src={cover}
          alt={title}
          fill
          sizes="160px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          priority
        />
      </div>
      <div className="flex flex-col gap-0.5 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground">
          {title}
        </h3>
        <p className="line-clamp-1 text-xs text-muted-foreground">{author}</p>
      </div>
    </article>
  );
}
