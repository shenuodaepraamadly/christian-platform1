import type { ReactNode } from "react";
import Link from "next/link";
import { BookOpen, Home, User, Users, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/app/auth/actions";
import NotificationBell from "@/components/notifications/NotificationBell";

export function HomeNavbar() {
  return (
    <header
      dir="rtl"
      className="sticky top-0 z-50 border-b border-border bg-background/40 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/home"
          className="shrink-0 text-lg font-bold text-foreground sm:text-xl"
        >
          المنصة المسيحية
        </Link>

        <nav className="flex items-center gap-1 sm:flex flex-col sm:flex-row">
          <NavLink href="/home" icon={<Home className="size-4" />}>
            الرئيسية
          </NavLink>
          <NavLink href="/fathers" icon={<Users className="size-4" />}>
            الآباء
          </NavLink>
          <NavLink href="/books" icon={<BookOpen className="size-4" />}>
            الكتب
          </NavLink>
          <NavLink href="/our-videos" icon={<Video className="size-4" />}>
            فيديوهاتنا
          </NavLink>
          <NavLink href="/profile" icon={<User className="size-4" />}>
            الملف الشخصي
          </NavLink>
        </nav>

        <div className="flex items-center gap-4">
          <NotificationBell />
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              تسجيل الخروج
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}

function NavLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {icon}
      {children}
    </Link>
  );
}