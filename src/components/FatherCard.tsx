import Image from "next/image";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PLACEHOLDER_AVATAR } from "@/lib/constants";

export type FatherCardProps = {
  id: string;
  name: string;
  bio: string;
  avatar?: string;
  className?: string;
};

export default function FatherCard({
  id,
  name,
  bio,
  avatar = PLACEHOLDER_AVATAR,
  className,
}: FatherCardProps) {
  return (
    <Link
      href={`/fathers/${id}`}
      className={cn(
        "block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl",
        className
      )}
    >
      <Card className="h-full overflow-hidden bg-card/50 backdrop-blur-sm border border-border transition-all duration-300 hover:-translate-y-1 hover:bg-card/70 hover:shadow-lg">
        <CardContent className="flex flex-col items-center p-6 text-center">
          <div className="relative mb-4 size-24 overflow-hidden rounded-full ring-2 ring-primary/10">
            <Image
              src={avatar}
              alt={name}
              fill
              sizes="96px"
              className="object-cover"
            />
          </div>
          <h3 className="mb-2 text-lg font-bold text-foreground">{name}</h3>
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {bio}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
