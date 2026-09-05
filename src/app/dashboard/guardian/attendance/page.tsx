"use client";

import React from "react";
import { Clock } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import GuardianAttendanceTableComponent from "../_components/GuardianAttendanceTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";

export default function GuardianAttendancePage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("attendances:read") && hasRoleType("guardian");

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Pantau Kehadiran" 
          subtitle="Lihat riwayat kehadiran, lokasi absen, dan jam masuk anak Anda."
          icon={Clock}
        />
        
        <GuardianAttendanceTableComponent />
      </div>
    </PermissionGate>
  );
}
