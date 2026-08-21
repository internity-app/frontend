"use client";

import React from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";
import StudentGradesTableComponent from "../../student/grades/_components/StudentGradesTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";

export default function GuardianGradesPage() {
  const { hasPermission, hasRoleType } = useAuthStore();
  const canRead = hasPermission("certificates:read") && hasRoleType("guardian");

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        <PageHeader 
          title="Pantau Nilai & Sertifikat" 
          subtitle="Lihat rekapitulasi nilai akhir dan unduh sertifikat PKL anak Anda."
        />
        
        <StudentGradesTableComponent />
      </div>
    </PermissionGate>
  );
}
