"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/shared/loading";
import { useGetMe } from "@/hooks";
import { getRoleDashboardPath, type UserRole } from "@/lib/auth";

interface RoleGuardProps {
  allowedRole: UserRole[];
  children: React.ReactNode;
}

export function RoleGuard({ allowedRole, children }: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data, isLoading } = useGetMe();

  const user = data?.data;
  const isAllowed = user ? allowedRole.includes(user.role) : false;

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace(
        `/login?callbackUrl=${encodeURIComponent(pathname || "/dashboard")}`,
      );
      return;
    }

    if (!isLoading && user && !allowedRole.includes(user.role)) {
      router.replace(getRoleDashboardPath(user.role));
    }
  }, [isLoading, user, allowedRole, pathname, router]);

  if (isLoading || !user || !isAllowed) {
    return <Loading />;
  }

  return <>{children}</>;
}
