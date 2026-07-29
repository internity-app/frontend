"use client";

import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

export default function AttendanceReportRedirect() {
  const { hasRoleType, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (hasRoleType("company")) {
      router.replace("/dashboard/reports/company/attendance");
    } else {
      router.replace("/dashboard/reports/school/attendance");
    }
  }, [hasRoleType, isLoading, router]);

  return (
    <div className="flex h-[50vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
    </div>
  );
}
