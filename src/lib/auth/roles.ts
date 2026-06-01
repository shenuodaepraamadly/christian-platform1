export const USER_ROLES = ["user", "admin", "system-admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: string | null | undefined): value is UserRole {
  return USER_ROLES.includes(value as UserRole);
}

export function isEmployee(role: string | null | undefined): boolean {
  return role === "admin" || role === "system-admin";
}

export function isSystemAdmin(role: string | null | undefined): boolean {
  return role === "system-admin";
}
