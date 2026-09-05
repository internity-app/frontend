"use client";

import React from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import WeeklyReportTableComponent from "./_components/WeeklyReportTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { Calendar } from "lucide-react";

export default function StudentWeeklyReportPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("weekly-approvals:read") && hasRoleType("student");

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Laporan Mingguan" 
          subtitle="Pantau status persetujuan laporan mingguan dari Pembimbing Sekolah dan Industri."
          icon={Calendar}
        />
        
        <WeeklyReportTableComponent />
      </div>
    </PermissionGate>
  );
}
