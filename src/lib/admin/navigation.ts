import { isEmployee, isSystemAdmin } from "@/lib/auth/roles";

export const adminNavIconKeys = [
  "layout-dashboard",
  "church",
  "book-open",
  "video",
  "users",
  "user-cog",
  "palette",
  "shield",
  "tags",
] as const;

export type AdminNavIconKey = (typeof adminNavIconKeys)[number];

export type AdminNavItem = {
  href: string;
  label: string;
  icon: AdminNavIconKey;
};

export const contentAdminNav: AdminNavItem[] = [
  { href: "/admin", label: "نظرة عامة", icon: "layout-dashboard" },
  { href: "/admin/fathers", label: "إدارة الآباء", icon: "church" },
  { href: "/admin/categories", label: "إدارة التصنيفات", icon: "tags" },
  { href: "/admin/videos", label: "الفيديوهات", icon: "video" },
  { href: "/admin/platform-videos", label: "فيديوهات المنصة", icon: "video" },
  { href: "/admin/books", label: "الكتب", icon: "book-open" },
];

export const systemAdminNav: AdminNavItem[] = [
  { href: "/system-admin", label: "إحصائيات النظام", icon: "layout-dashboard" },
  { href: "/system-admin/users", label: "إدارة المستخدمين", icon: "users" },
  { href: "/system-admin/employees", label: "إدارة الموظفين", icon: "user-cog" },
  { href: "/system-admin/theme", label: "إعدادات المنصة", icon: "palette" },
  { href: "/system-admin/reported-comments", label: "سجل الإبلاغات", icon: "shield" },
];

export function getContentAdminNavItems(role: string): AdminNavItem[] {
  if (!isEmployee(role)) {
    return [];
  }

  const items = [...contentAdminNav];

  if (isSystemAdmin(role)) {
    items.push({
      href: "/system-admin",
      label: "مدير النظام",
      icon: "shield",
    });
  }

  return items;
}

export function getSystemAdminNavItems(role: string): AdminNavItem[] {
  if (!isSystemAdmin(role)) {
    return [];
  }

  return systemAdminNav;
}
