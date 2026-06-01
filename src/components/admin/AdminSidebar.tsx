"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Church,
  LayoutDashboard,
  Palette,
  Shield,
  Tags,
  UserCog,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { AdminNavIconKey, AdminNavItem } from "@/lib/admin/navigation";
import { cn } from "@/lib/utils";

export type { AdminNavItem };

const adminNavIcons: Record<AdminNavIconKey, LucideIcon> = {
  "layout-dashboard": LayoutDashboard,
  church: Church,
  "book-open": BookOpen,
  video: Video,
  users: Users,
  "user-cog": UserCog,
  palette: Palette,
  shield: Shield,
  tags: Tags,
};

type AdminSidebarProps = {
  title: string;
  subtitle: string;
  items: AdminNavItem[];
  homeHref?: string;
};

export function AdminSidebar({
  title,
  subtitle,
  items,
  homeHref = "/home",
}: AdminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-l border-border bg-card">
      <div className="border-b border-border p-5">
        <Link href={homeHref} className="text-xs text-muted-foreground hover:text-foreground">
          ← العودة للمنصة
        </Link>
        <h1 className="mt-2 text-lg font-bold text-foreground">{title}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = adminNavIcons[item.icon];
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
