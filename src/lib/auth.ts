export type UserRole = "CUSTOMER" | "TECHNICIAN" | "ADMIN";

export const ACCESS_TOKEN_COOKIE = "accessToken";
export const REFRESH_TOKEN_COOKIE = "refreshToken";

const ROLE_DASHBOARDS: Record<UserRole, string> = {
  CUSTOMER: "/dashboard/customer",
  TECHNICIAN: "/dashboard/technician",
  ADMIN: "/dashboard/admin",
};

export function isUserRole(value: unknown): value is UserRole {
  return value === "CUSTOMER" || value === "TECHNICIAN" || value === "ADMIN";
}

export function getRoleDashboardPath(role: unknown): string {
  return isUserRole(role) ? ROLE_DASHBOARDS[role] : "/dashboard";
}

export function getSafeCallbackUrl(value: string | null): string | null {
  if (!value) {
    return null;
  }

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return null;
  }

  const pathname = value.split(/[?#]/, 1)[0];

  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/dashboard"
  ) {
    return null;
  }

  return value;
}
