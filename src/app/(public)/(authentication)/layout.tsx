"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/shared/loading";
import { useGetMe } from "@/hooks";
import { getRoleDashboardPath } from "@/lib/auth";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data, isLoading } = useGetMe();
  const router = useRouter();

  const role = data?.data?.role;

  useEffect(() => {
    if (role) {
      router.replace(getRoleDashboardPath(role));
    }
  }, [role, router]);

  if (isLoading) {
    return <Loading />;
  }

  if (role) {
    return <Loading />;
  }

  return <>{children}</>;
}
