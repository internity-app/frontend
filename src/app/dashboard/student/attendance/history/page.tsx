"use client";

import React from "react";
import { Clock } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import AttendanceTableComponent from "../_components/AttendanceTableComponent";
import PageHeader from "@/components/ui/PageHeader";
import { useAuthStore } from "@/stores/useAuthStore";

export default function StudentAttendanceHistoryPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("attendances:read") && hasRoleType("student");

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Riwayat Kehadiran (Absensi)" 
          subtitle="Pantau riwayat absensi harian dan status validasi kehadiran Anda."
          icon={Clock}
        />
        <AttendanceTableComponent />
      </div>
    </PermissionGate>
  );
}
