"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loading } from "@/components/shared/loading";
import { useGetMe } from "@/hooks";
import { getRoleDashboardPath } from "@/lib/auth";

export default function DashboardPage() {
  const router = useRouter();
  const { data, isLoading } = useGetMe();

  const role = data?.data?.role;

  useEffect(() => {
    if (!isLoading && !role) {
      router.replace("/login");
      return;
    }

    if (role) {
      router.replace(getRoleDashboardPath(role));
    }
  }, [isLoading, role, router]);

  return <Loading />;
}
